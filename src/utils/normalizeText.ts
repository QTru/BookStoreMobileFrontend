/** Case- and accent-insensitive form for searching: "Tri Ân Độc Giả" -> "tri an doc gia". */
export const normalizeText = (text: string) =>
  text.replace(/đ/gi, 'd').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
