const persianNumberFormat = new Intl.NumberFormat("fa-IR");

export function toPersianNumber(value: number) {
  return persianNumberFormat.format(value);
}
