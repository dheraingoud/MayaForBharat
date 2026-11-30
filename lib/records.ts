// Turns what an owner typed into the value to store.

export function parseValue(text: string): string | number {
  const value = text.trim();
  const number = Number(value);
  return value !== "" && Number.isFinite(number) && !/^0[0-9]|^[+]/.test(value) && value.length < 12 && !/^[6-9][0-9]{9}$/.test(value) ? number : value;
}
