package dk.auramc.web;

import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.lang.reflect.Constructor;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.HashMap;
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

/** Read-only adapter for the supplied AuraTop 1.0.1. No counters are changed. */
public final class AuraWebBridge extends JavaPlugin {
    private ExecutorService network;
    private final AtomicBoolean sending = new AtomicBoolean(false);
    private Object stats;
    private Plugin auraPlugin;
    private Method top, name;
    private Object[] categories;
    private String endpoint, token;
    private long lastWarning;

    @Override public void onEnable() {
        saveDefaultConfig();
        endpoint = getConfig().getString("api-url", "").trim();
        token = getConfig().getString("ingest-token", "").trim();
        if (!endpoint.isEmpty() && token.length() < 32) {
            getLogger().warning("Udfyld api-url og ingest-token i AuraWebBridge/config.yml, og genstart serveren. Toplisterne sendes ikke endnu.");
            Bukkit.getPluginManager().disablePlugin(this);
            return;
        }
        try {
            if (!endpoint.isEmpty()) {
                URI uri = URI.create(endpoint);
                if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null || !uri.getPath().equals("/api/leaderboards/ingest")) throw new IllegalArgumentException();
            }
            Plugin aura = Bukkit.getPluginManager().getPlugin("AuraTop");
            auraPlugin = aura;
            if (aura == null || !aura.isEnabled()) throw new IllegalStateException("AuraTop er ikke startet.");
            Field statsField = aura.getClass().getDeclaredField("stats");
            statsField.setAccessible(true);
            stats = statsField.get(aura);
            Class<?> category = Class.forName("dk.auramc.top.Category", false, aura.getClass().getClassLoader());
            categories = category.getEnumConstants();
            top = stats.getClass().getDeclaredMethod("top", category); top.setAccessible(true);
            name = stats.getClass().getDeclaredMethod("name", String.class); name.setAccessible(true);
        } catch (Exception ex) {
            getLogger().warning("Kunne ikke forbinde til AuraTop 1.0.1. Kontrollér pluginversion og HTTPS-adressen. " + ex.getClass().getSimpleName());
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
                network.execute(() -> { try {
                    Path output = getDataFolder().toPath().resolve("leaderboards.json");
                    Path temporary = getDataFolder().toPath().resolve("leaderboards.json.tmp");
                    Files.write(temporary, payload.getBytes(StandardCharsets.UTF_8));
                    try { Files.move(temporary, output, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE); }
                    catch (java.nio.file.AtomicMoveNotSupportedException ex) { Files.move(temporary, output, StandardCopyOption.REPLACE_EXISTING); }
                    if (!endpoint.isEmpty()) upload(payload);
                } catch (Exception ex) { warn("Toplisterne kunne ikke gemmes eller sendes. " + ex.getClass().getSimpleName()); } finally { sending.set(false); } });
            } catch (Exception ex) {
                sending.set(false);
                warn("Kunne ikke læse AuraTop-statistikken. " + ex.getClass().getSimpleName());
            }
        }, 100L, ticks);
        getLogger().info("Gemmer AuraTops seks top 10-lister hver " + (ticks / 20) + ". sekund." + (endpoint.isEmpty() ? " API-upload er ikke aktiveret." : " API-upload er aktiveret."));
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
        appendVanilla(json);
        return json.append("}}").toString();
    }

    private void appendVanilla(StringBuilder json) throws Exception {
        Field disk = auraPlugin.getClass().getDeclaredField("diskStats"), live = auraPlugin.getClass().getDeclaredField("liveStats");
        disk.setAccessible(true); live.setAccessible(true);
        Map<String, Object> merged = new HashMap<>();
        for (Map.Entry<?, ?> e : ((Map<?, ?>) disk.get(auraPlugin)).entrySet()) merged.put((String) e.getKey(), e.getValue());
        ClassLoader loader = auraPlugin.getClass().getClassLoader();
        Class<?> totals = Class.forName("dk.auramc.top.VanillaStats$Totals", false, loader);
        Field ticks = totals.getDeclaredField("ticks"), blocks = totals.getDeclaredField("blocks"); ticks.setAccessible(true); blocks.setAccessible(true);
        Constructor<?> constructor = totals.getDeclaredConstructor(long.class, long.class); constructor.setAccessible(true);
        for (Map.Entry<?, ?> e : ((Map<?, ?>) live.get(auraPlugin)).entrySet()) {
            Object previous = merged.get(e.getKey()), value = e.getValue();
            merged.put((String) e.getKey(), previous == null ? value : constructor.newInstance(Math.max(ticks.getLong(previous), ticks.getLong(value)), Math.max(blocks.getLong(previous), blocks.getLong(value))));
        }
        Class<?> vanilla = Class.forName("dk.auramc.top.VanillaStats", false, loader);
        Method vanillaTop = vanilla.getDeclaredMethod("top", Map.class, boolean.class); vanillaTop.setAccessible(true);
        for (boolean playtime : new boolean[]{true, false}) {
            json.append(',').append(quote(playtime ? "playtime" : "minedBlocks")).append(":[");
            int count = 0;
            for (Object entry : (List<?>) vanillaTop.invoke(null, merged, playtime)) {
                Field idField = entry.getClass().getDeclaredField("id"), valueField = entry.getClass().getDeclaredField("kills"); idField.setAccessible(true); valueField.setAccessible(true);
                UUID uuid = UUID.fromString((String) idField.get(entry));
                String playerName = (String) name.invoke(stats, uuid.toString());
                if (playerName == null) playerName = Bukkit.getOfflinePlayer(uuid).getName();
                long value = valueField.getLong(entry);
                if (playerName == null || !playerName.matches("[A-Za-z0-9_]{1,16}") || value < 0 || value > 9007199254740991L) continue;
                if (count++ > 0) json.append(',');
                json.append("{\"uuid\":").append(quote(uuid.toString())).append(",\"name\":").append(quote(playerName)).append(",\"value\":").append(value).append('}');
                if (count >= 10) break;
            }
            json.append(']');
        }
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
