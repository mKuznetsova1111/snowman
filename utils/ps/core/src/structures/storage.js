const defaultStorage = {
  setItem(key, value) {
    this[key] = value;
  },
  getItem(key) {
    return this[key];
  },
  removeItem(key) {
    delete this[key];
  },
};

export function storage(_key, onUpdate, storageType) {
  let key = _key;
  let localStorage = defaultStorage;

  try {
    localStorage = globalThis?.[storageType] ?? globalThis?.localStorage ?? defaultStorage;
  } catch (e) {}

  const update = data => {
    if (typeof onUpdate === "function") {
      onUpdate(data);
    }
  };

  return {
    setPostfix(postfix) {
      key = `${_key}${postfix}`;
    },
    save(data) {
      try {
        if (data) {
          localStorage.setItem(key, JSON.stringify(data));
        } else {
          localStorage.removeItem(key);
        }
      } catch (e) {}
      update(data);
    },
    load() {
      let value;

      try {
        value = localStorage.getItem(key);
      } catch (e) {
        return {};
      }

      if (!value) return {};

      try {
        const info = JSON.parse(value);
        update(info);
        return info;
      } catch (e) {
        try {
          localStorage.removeItem(key);
        } catch (e) {}
      }
      return {};
    },
  };
}
