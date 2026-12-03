(() => {
  let folder;

  async function folderStorage(mode, operation) {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open("flipsmart-trial-folder", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("folders");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction("folders", mode);
        const request = operation(transaction.objectStore("folders"));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error);
        transaction.onerror = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }

  window.flipSmartTrial = {
    folderSupported: () => typeof window.showDirectoryPicker === "function",
    async restoreFolder() {
      folder = await folderStorage("readonly", store => store.get("backup"));
      return !!folder && await folder.queryPermission({ mode: "readwrite" }) === "granted";
    },
    async chooseFolder() {
      try {
        folder = await window.showDirectoryPicker({ id: "flipsmart", mode: "readwrite" });
      } catch (error) {
        if (error.name === "AbortError") return false;
        throw error;
      }
      await folderStorage("readwrite", store => store.put(folder, "backup"));
      return true;
    },
    async writeBackup(filename, bytes) {
      const file = await folder.getFileHandle(filename, { create: true });
      const writer = await file.createWritable();
      try {
        await writer.write(bytes);
        await writer.close();
      } catch (error) {
        await writer.abort().catch(() => {});
        throw error;
      }
    }
  };
})();
