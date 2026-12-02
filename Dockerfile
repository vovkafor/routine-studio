FROM node:22-alpine
WORKDIR /app
ENV ROUTINE_HOST=0.0.0.0 PORT=4173
COPY --chown=node:node index.html style.css ./
COPY --chown=node:node src ./src
COPY --chown=node:node tools/serve.mjs ./tools/serve.mjs
USER node
EXPOSE 4173
HEALTHCHECK --interval=15s --timeout=3s CMD node -e "fetch('http://127.0.0.1:4173/').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "tools/serve.mjs"]
