// server.js
const express = require("express");
const cors = require("cors");
const {
  calcularIrrfTabela,
  calcularReducaoReforma,
} = require("./src/irrfCalculator");
const { calcularINSSProgressivo } = require("./src/inssCalculator");

const app = express();
const PORT = process.env.PORT || 3001;

// Parâmetros fixos
const DEDUCAO_DEPENDENTE = 189.59;
const DEDUCAO_SIMPLIFICADA = 607.2;

app.use(cors());
app.use(express.json());

function parseValor(input) {
  if (typeof input === "number") return input;
  if (input === null || input === undefined) return NaN;

  const str = String(input).trim();
  if (!str) return NaN;

  if (str.includes(",")) {
    const normalizado = str.replace(/\./g, "").replace(",", ".");
    return Number(normalizado);
  }

  return Number(str);
}

/**
 * MODE NOVO (recomendado):
 *  Body: { salario_bruto, dependentes }
 *    → usa salário_bruto como "rendimento tributável" da reforma
 *
 * MODE ANTIGO:
 *  Body: { rendimento }
 *    → trata rendimento como base de IRRF (sem INSS/simplificada/dependentes)
 */

app.post("/api/calcular-irrf", (req, res) => {
  try {
    const { salario_bruto, dependentes, rendimento } = req.body || {};

    // --- MODO NOVO: salário bruto + dependentes ---
    if (salario_bruto !== undefined && salario_bruto !== null) {
      let rendTrib = parseValor(salario_bruto); // rendimento tributável cheio
      if (!isFinite(rendTrib) || rendTrib < 0) {
        return res.status(400).json({ error: "Salário bruto inválido." });
      }

      rendTrib = Math.round(rendTrib * 100) / 100;
      const deps = Number(dependentes || 0);

      // 1) INSS real pela tabela progressiva
      const inssReal = calcularINSSProgressivo(rendTrib);

      // 2) Dedução mais vantajosa: INSS x simplificada
      const deducaoEscolhida = Math.max(inssReal, DEDUCAO_SIMPLIFICADA);

      // 3) Dedução de dependentes
      const deducaoDep = deps * DEDUCAO_DEPENDENTE;

      // 4) Base de cálculo da tabela do IRRF (2025)
      let baseIrrf = rendTrib - deducaoEscolhida - deducaoDep;
      if (baseIrrf < 0) baseIrrf = 0;
      baseIrrf = Math.round(baseIrrf * 100) / 100;

      // 5) IRRF 2025 (sem reforma): cálculo clássico na base
      const {
        irTabela,
        aliquota,
        deducao: deducaoIr,
        faixaIndex,
      } = calcularIrrfTabela(baseIrrf);

      const ir2025 = irTabela;

      // 6) Redução da reforma 2026, calculada sobre o rendimento tributável CHEIO
      const { reducaoReforma, tipoBeneficio } = calcularReducaoReforma(
        rendTrib,
        irTabela
      );

      // 7) IRRF 2026 (com reforma)
      const ir2026 = Math.max(
        0,
        Number((irTabela - reducaoReforma).toFixed(2))
      );

      return res.json({
        // Entradas
        salario_bruto: rendTrib,
        rendimento_tributavel: rendTrib,
        dependentes: deps,

        // Deduções
        inss_real: inssReal,
        deducao_simplificada: DEDUCAO_SIMPLIFICADA,
        deducao_utilizada: deducaoEscolhida,
        deducao_dependentes: deducaoDep,

        // Base da tabela
        base_irrf: baseIrrf,

        // IR clássico (2025)
        ir_tabela: irTabela,
        aliquota,
        deducao_ir: deducaoIr,
        faixa_index: faixaIndex,
        ir_2025: ir2025,

        // Reforma (2026)
        reducao_reforma: reducaoReforma,
        tipo_beneficio: tipoBeneficio,
        ir_devido: ir2026,
        ir_2026: ir2026,
      });
    }

    // --- MODO ANTIGO: recebe diretamente a base tributável ---
    if (rendimento === undefined || rendimento === null) {
      return res.status(400).json({
        error:
          "Informe o salário bruto (salario_bruto) ou a base tributável (rendimento).",
      });
    }

    let base = parseValor(rendimento);
    if (!isFinite(base) || base < 0) {
      return res.status(400).json({ error: "Rendimento inválido." });
    }

    base = Math.round(base * 100) / 100;

    const {
      irTabela,
      aliquota,
      deducao: deducaoIr,
      faixaIndex,
    } = calcularIrrfTabela(base);

    const { reducaoReforma, tipoBeneficio } = calcularReducaoReforma(
      base,
      irTabela
    );

    const ir2026 = Math.max(
      0,
      Number((irTabela - reducaoReforma).toFixed(2))
    );

    return res.json({
      rendimento_tributavel: base,
      base_irrf: base,
      ir_tabela: irTabela,
      aliquota,
      deducao_ir: deducaoIr,
      faixa_index: faixaIndex,
      ir_2025: irTabela,
      reducao_reforma: reducaoReforma,
      tipo_beneficio: tipoBeneficio,
      ir_devido: ir2026,
      ir_2026: ir2026,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno ao calcular IRRF." });
  }
});

app.listen(PORT, () => {
  console.log(`API IRRF (EB Calc) rodando em http://localhost:${PORT}`);
});
