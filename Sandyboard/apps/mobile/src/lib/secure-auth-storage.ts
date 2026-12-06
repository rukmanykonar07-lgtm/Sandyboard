import * as SecureStore from 'expo-secure-store';

// SecureStore caps individual values at 2 KB on some platforms. Supabase
// sessions can exceed that, so store versioned chunks and atomically swap the
// small manifest only after every encrypted chunk is written.
const CHUNK_SIZE = 400;
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

type Manifest = { generation: string; parts: number };

export const secureAuthStorage = {
  async getItem(key: string): Promise<string | null> {
    const rawManifest = await SecureStore.getItemAsync(`${key}.manifest`, options);
    if (!rawManifest) return null;

    let manifest: Manifest;
    try {
      manifest = JSON.parse(rawManifest) as Manifest;
    } catch {
      return null;
    }

    if (!manifest.generation || !Number.isInteger(manifest.parts) || manifest.parts < 1) {
      return null;
    }

    const chunks = await Promise.all(
      Array.from({ length: manifest.parts }, (_, index) =>
        SecureStore.getItemAsync(`${key}.${manifest.generation}.${index}`, options),
      ),
    );

    return chunks.every((chunk): chunk is string => chunk !== null) ? chunks.join('') : null;
  },

  async setItem(key: string, value: string): Promise<void> {
    const oldRaw = await SecureStore.getItemAsync(`${key}.manifest`, options);
    let oldManifest: Manifest | null = null;
    if (oldRaw) {
      try {
        oldManifest = JSON.parse(oldRaw) as Manifest;
      } catch {
        oldManifest = null;
      }
    }

    const generation = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const codePoints = Array.from(value);
    const parts = Math.max(1, Math.ceil(codePoints.length / CHUNK_SIZE));
    for (let index = 0; index < parts; index += 1) {
      await SecureStore.setItemAsync(
        `${key}.${generation}.${index}`,
        codePoints.slice(index * CHUNK_SIZE, (index + 1) * CHUNK_SIZE).join(''),
        options,
      );
    }

    await SecureStore.setItemAsync(
      `${key}.manifest`,
      JSON.stringify({ generation, parts } satisfies Manifest),
      options,
    );

    if (oldManifest?.generation && Number.isInteger(oldManifest.parts)) {
      await Promise.all(
        Array.from({ length: oldManifest.parts }, (_, index) =>
          SecureStore.deleteItemAsync(`${key}.${oldManifest!.generation}.${index}`),
        ),
      );
    }
  },

  async removeItem(key: string): Promise<void> {
    const rawManifest = await SecureStore.getItemAsync(`${key}.manifest`, options);
    await SecureStore.deleteItemAsync(`${key}.manifest`);
    if (!rawManifest) return;

    try {
      const manifest = JSON.parse(rawManifest) as Manifest;
      if (manifest.generation && Number.isInteger(manifest.parts)) {
        await Promise.all(
          Array.from({ length: manifest.parts }, (_, index) =>
            SecureStore.deleteItemAsync(`${key}.${manifest.generation}.${index}`),
          ),
        );
      }
    } catch {
      // A malformed manifest is already removed; there is no safe key list to clean up.
    }
  },
};
