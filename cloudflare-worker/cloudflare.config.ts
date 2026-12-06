export default {
  name: "holybird-resort-api",
  main: "src/index.js",
  compatibilityDate: "2026-12-06",
  observability: {
    enabled: true,
    traces: {
      enabled: true,
    },
  },
  d1Databases: [
    {
      binding: "DB",
      databaseName: "holybird-resort-db",
      databaseId: "4c99dbed-36a0-480b-8ddd-017397af4fc5",
    },
  ],
};
