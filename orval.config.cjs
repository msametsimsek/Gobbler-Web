module.exports = {
  gobbler: {
    input: { target: './openapi/gobbler-service.json' },
    output: {
      mode: 'split',
      target: './src/services/generated/gobbler.ts',
      schemas: './src/services/generated/models',
      client: 'axios-functions',
      clean: true,
      override: {
        mutator: { path: './src/services/api/http.ts', name: 'gobblerHttp' },
      },
    },
  },
};
