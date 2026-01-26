// src/inssCalculator.js

// Tabela de contribuição ao INSS 2025 (salário de contribuição)
// Período 01/01/2026 a 31/12/2026
// Alíquotas progressivas por faixa
const TABELA_INSS_2025 = [
  { teto: 1621.0, aliquota: 0.075 },
  { teto: 2902.84, aliquota: 0.09 },
  { teto: 4354.27, aliquota: 0.12 },
  { teto: 8475.55, aliquota: 0.14 },
];

/**
 * Calcula o INSS de forma progressiva por faixas,
 * como no exemplo dos R$ 6.000,00.
 *
 * @param {number} salario - salário bruto mensal / rendimento tributável
 * @returns {number} desconto de INSS (2 casas decimais)
 */
function calcularINSSProgressivo(salario) {
  let base = Number(salario) || 0;
  if (base <= 0) return 0;

  let total = 0;
  let limiteAnterior = 0;

  for (const faixa of TABELA_INSS_2025) {
    const tetoFaixa = faixa.teto;

    if (base > limiteAnterior) {
      const valorFaixa = Math.min(base, tetoFaixa) - limiteAnterior;
      if (valorFaixa > 0) {
        total += valorFaixa * faixa.aliquota;
      }
      limiteAnterior = tetoFaixa;
    } else {
      break;
    }
  }

  return Math.round(total * 100) / 100;
}

module.exports = {
  TABELA_INSS_2026,
  calcularINSSProgressivo,
};

