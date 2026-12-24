const emptySentry = new Proxy(() => {}, {
  get: () => emptySentry,
  apply: (_, __, args) => (typeof args[0] === "function" ? args[0](emptySentry) : undefined),
});

export default emptySentry;
