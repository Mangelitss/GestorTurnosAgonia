// =============================================================
//  PLURALES
//  En lugar de "3 procesión(es)" o "1 publicada(s)", la frase
//  concuerda con el numero:
//
//    cuenta(1, 'procesión', 'procesiones')   -> "1 procesión"
//    cuenta(3, 'procesión', 'procesiones')   -> "3 procesiones"
//    plural(2, 'se mantiene', 'se mantienen') -> "se mantienen"
// =============================================================

export function plural(n, singular, varios) {
  return n === 1 ? singular : varios
}

export function cuenta(n, singular, varios) {
  return `${n} ${plural(n, singular, varios)}`
}
