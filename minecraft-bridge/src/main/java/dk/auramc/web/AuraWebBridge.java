package dk.auramc.web;

import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import org.bukkit.Bukkit;
import org.bukkit.plugin.Plugin;
import org.bukkit.plugin.java.JavaPlugin;

/** Read-only adapter for the supplied AuraTop 1.0.0. No counters are changed. */
public final class AuraWebBridge extends JavaPlugin {
    private ExecutorService network;
    private final AtomicBoolean sending = new AtomicBoolean(false);
    private Object stats;
    private Method top, name;
    private Object[] categories;
    private String endpoint, token;
    private long lastWarning;

    @Override public void onEnable() {
        saveDefaultConfig();
        endpoint = getConfig().getString("api-url", "").trim();
        token = getConfig().getString("ingest-token", "").trim();
        if (endpoint.isEmpty() || token.length() < 32) {
            getLogger().warning("Udfyld api-url og ingest-token i AuraWebBridge/config.yml, og genstart serveren. Toplisterne sendes ikke endnu.");
            Bukkit.getPluginManager().disablePlugin(this);
            return;
        }
        try {
            URI uri = URI.create(endpoint);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null || !uri.getPath().equals("/api/leaderboards/ingest")) throw new IllegalArgumentException();
            Plugin aura = Bukkit.getPluginManager().getPlugin("AuraTop");
            if (aura == null || !aura.isEnabled()) throw new IllegalStateException("AuraTop er ikke startet.");
            Field statsField = aura.getClass().getDeclaredField("stats");
            statsField.setAccessible(true);
            stats = statsField.get(aura);
            Class<?> category = Class.forName("dk.auramc.top.Category", false, aura.getClass().getClassLoader());
            categories = category.getEnumConstants();
            top = stats.getClass().getDeclaredMethod("top", category); top.setAccessible(true);
            name = stats.getClass().getDeclaredMethod("name", String.class); name.setAccessible(true);
        } catch (Exception ex) {
            getLogger().warning("Kunne ikke forbinde til AuraTop 1.0.0. Kontrollér pluginversion og HTTPS-adressen. " + ex.getClass().getSimpleName());
            Bukkit.getPluginManager().disablePlugin(this);
            return;
        }
        network = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r, "AuraWebBridge-upload"); t.setDaemon(true); return t; });
        long ticks = Math.max(15, getConfig().getInt("update-seconds", 30)) * 20L;
        // AuraTop/Skript reads happen on the server thread. Only HTTP runs asynchronously.
        Bukkit.getScheduler().runTaskTimer(this, () -> {
            if (!sending.compareAndSet(false, true)) return;
            try {
                final String payload = snapshot();
                network.execute(() -> { try { upload(payload); } catch (Exception ex) { warn("Hjemmesiden modtog ikke toplisterne. Kontrollér API og token. " + ex.getClass().getSimpleName()); } finally { sending.set(false); } });
            } catch (Exception ex) {
                sending.set(false);
                warn("Kunne ikke læse AuraTop-statistikken. " + ex.getClass().getSimpleName());
            }
        }, 100L, ticks);
        getLogger().info("Læser AuraTops fire top 10-lister og sender dem til hjemmesiden hver " + (ticks / 20) + ". sekund.");
    }

    private String snapshot() throws Exception {
        StringBuilder json = new StringBuilder("{\"updatedAt\":").append(quote(Instant.now().toString())).append(",\"boards\":{");
        int boards = 0;
        for (Object category : categories) {
            String key;
            switch (((Enum<?>) category).name()) {
                case "FANGE": key = "prisonerKills"; break;
                case "VAGT": key = "guardKills"; break;
                case "OFFICER": key = "officerKills"; break;
                case "INSPEKTOER": key = "inspectorKills"; break;
                default: continue;
            }
            if (boards++ > 0) json.append(',');
            json.append(quote(key)).append(":[");
            List<?> entries = (List<?>) top.invoke(stats, category);
            int players = 0;
            for (Object entry : entries) {
                Field idField = entry.getClass().getDeclaredField("id"), killsField = entry.getClass().getDeclaredField("kills");
                idField.setAccessible(true); killsField.setAccessible(true);
                String id = UUID.fromString((String) idField.get(entry)).toString();
                String playerName = (String) name.invoke(stats, id);
                long kills = killsField.getLong(entry);
                if (playerName == null || !playerName.matches("[A-Za-z0-9_]{1,16}") || kills < 0 || kills > 9007199254740991L) continue;
                if (players++ > 0) json.append(',');
                json.append("{\"uuid\":").append(quote(id)).append(",\"name\":").append(quote(playerName)).append(",\"value\":").append(kills).append('}');
                if (players >= 10) break;
            }
            json.append(']');
        }
        if (boards != 4) throw new IllegalStateException("De fire forventede kategorier blev ikke fundet.");
        return json.append("}}").toString();
    }

    private void upload(String json) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(endpoint).openConnection();
        connection.setConnectTimeout(5000); connection.setReadTimeout(5000); connection.setInstanceFollowRedirects(false);
        connection.setRequestMethod("POST"); connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
        connection.setRequestProperty("Authorization", "Bearer " + token); connection.setDoOutput(true);
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8); connection.setFixedLengthStreamingMode(bytes.length);
        try {
            try (OutputStream out = connection.getOutputStream()) { out.write(bytes); }
            int code = connection.getResponseCode();
            if (code < 200 || code >= 300) throw new IllegalStateException("API HTTP " + code);
            try (InputStream input = connection.getInputStream()) { byte[] buffer = new byte[256]; while (input.read(buffer) != -1) {} }
        } finally { connection.disconnect(); }
    }
    private static String quote(String value) {
        StringBuilder escaped = new StringBuilder("\"");
        for (char c : value.toCharArray()) {
            if (c == '"' || c == '\\') escaped.append('\\').append(c);
            else if (c < 32) escaped.append(String.format("\\u%04x", (int) c));
            else escaped.append(c);
        }
        return escaped.append('"').toString();
    }
    private void warn(String message) { long now = System.currentTimeMillis(); if (now - lastWarning > 60000) { lastWarning = now; getLogger().warning(message); } }
    @Override public void onDisable() { Bukkit.getScheduler().cancelTasks(this); if (network != null) network.shutdownNow(); }
}
