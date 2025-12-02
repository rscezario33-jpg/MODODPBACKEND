// src/irrfCalculator.js

// Tabela progressiva mensal – período 01/05/2025 a 31/12/2025
// Dependente: 189,59
const TABELA_IRRF_2025 = [
  { ate: 2428.80, aliquota: 0.0,   deducao: 0.0 },
  { ate: 2826.65, aliquota: 0.075, deducao: 182.16 },
  { ate: 3751.05, aliquota: 0.15,  deducao: 394.16 },
  { ate: 4664.68, aliquota: 0.225, deducao: 675.49 },
  { ate: Infinity, aliquota: 0.275, deducao: 908.73 },
];

/**
 * IRRF pela tabela progressiva (sem reforma).
 * Base = base de cálculo depois de INSS/simplificada + dependentes.
 *
 * @param {number} baseTributavel
 * @returns {{irTabela: number, aliquota: number, deducao: number, faixaIndex: number}}
 */
function calcularIrrfTabela(baseTributavel) {
  const base = Number(baseTributavel) || 0;
  if (base <= 0) {
    return { irTabela: 0, aliquota: 0, deducao: 0, faixaIndex: -1 };
  }

  const faixaIndex = TABELA_IRRF_2025.findIndex((row) => base <= row.ate);
  const faixa =
    faixaIndex === -1
      ? TABELA_IRRF_2025[TABELA_IRRF_2025.length - 1]
      : TABELA_IRRF_2025[faixaIndex];

  const bruto = base * faixa.aliquota;
  const irTabela = bruto - faixa.deducao;

  return {
    irTabela: Math.max(0, Number(irTabela.toFixed(2))),
    aliquota: faixa.aliquota,
    deducao: faixa.deducao,
    faixaIndex,
  };
}

/**
 * Redução da reforma (Lei 15.270/2025) calculada
 * sobre o RENDIMENTO TRIBUTÁVEL CHEIO (antes das deduções).
 *
 * Regras:
 *  A) Até 5.000 → isenção total (redução = IR da tabela, na prática IR final = 0)
 *  B) De 5.000,01 a 7.350 → Redução linear:
 *       Redução = 978,62 − (0,133145 × rendimento)
 *  C) Acima de 7.350 → sem redução (0)
 *
 * Sempre limitada para não ultrapassar o IR da tabela.
 *
 * @param {number} rendimentoTributavel - ex.: 6.000,00
 * @param {number} irTabela             - IR calculado na tabela progressiva
 * @returns {{reducaoReforma: number, tipoBeneficio: "A"|"B"|"C"|null}}
 */
function calcularReducaoReforma(rendimentoTributavel, irTabela) {
  const rend = Number(rendimentoTributavel) || 0;
  const ir = Number(irTabela) || 0;

  if (ir <= 0 || rend <= 0) {
    return { reducaoReforma: 0, tipoBeneficio: null };
  }

  // A) até 5.000 → isenção total: IR final = 0
  if (rend <= 5000) {
    const reducao = ir; // zera o IR
    return {
      reducaoReforma: Number(reducao.toFixed(2)),
      tipoBeneficio: "A",
    };
  }

  // B) 5.000,01 até 7.350 → fórmula linear
  if (rend <= 7350) {
    const reducaoBruta = 978.62 - 0.133145 * rend;
    const reducao = Math.max(0, Math.min(ir, reducaoBruta));
    return {
      reducaoReforma: Number(reducao.toFixed(2)),
      tipoBeneficio: "B",
    };
  }

  // C) acima de 7.350 → sem redução extra
  return {
    reducaoReforma: 0,
    tipoBeneficio: "C",
  };
}

module.exports = {
  TABELA_IRRF_2025,
  calcularIrrfTabela,
  calcularReducaoReforma,
};
