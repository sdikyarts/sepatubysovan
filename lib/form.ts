/** A text field from a submitted form; "" when missing (or a file, which these forms never send). */
export function formText(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
}
