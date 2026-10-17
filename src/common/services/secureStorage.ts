/* Small key/value storage for the JWT, business code and branding cache.
 *
 * On iOS/Android this is expo-secure-store (Keychain / Keystore). The web
 * build resolves secureStorage.web.ts instead — expo-secure-store has no web
 * implementation and throws "getValueWithKeyAsync is not a function". */
export { getItemAsync, setItemAsync, deleteItemAsync } from "expo-secure-store";
