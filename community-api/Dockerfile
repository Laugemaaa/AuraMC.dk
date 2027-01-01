FROM node:24-alpine
WORKDIR /app
COPY package.json hub-data.js application-forms.js ./
COPY community-api/*.mjs ./community-api/
RUN mkdir /data && chown node:node /data
ENV HOST=0.0.0.0 PORT=8080 DB_PATH=/data/community.sqlite
VOLUME ["/data"]
USER node
EXPOSE 8080
CMD ["node", "community-api/server.mjs"]
