
import { GoogleGenAI } from "@google/genai";
import { ProgramState } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getAINarrative = async (state: ProgramState) => {
  try {
    const prompt = `
      Você é um Chief Governance Officer (CGO) da GDM Seeds.
      Sua audiência é o Comitê Executivo de Projetos.
      Gere um relatório de síntese de governança (3 parágrafos curtos).
      
      FOCO:
      1. Saúde do Portfólio (Atrasos x Orçamento).
      2. Status das Change Requests e Riscos não mitigados.
      3. Recomendação de governança para o próximo comitê.
      
      DADOS:
      - Projetos Totais: ${state.projects.length}
      - Orçamento: +${state.financials.variation}% vs Plano.
      - Riscos Altos: ${state.risks.filter(r => r.level === 'HIGH').length}.
      - CRs Abertas: ${state.changeRequests.filter(c => c.status === 'OPEN').length}.
      
      Use um tom executivo, formal e baseado em evidências (Português).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text || "Sumário de governança indisponível.";
  } catch (error) {
    console.error("Governance Summary Error:", error);
    return "Sumário de governança indisponível no momento.";
  }
};

export const simulateScenario = async (question: string, state: ProgramState) => {
  try {
    const prompt = `
      Você é o Analista Senior do PMO Global. Responda à dúvida do Board sobre o impacto desta mudança.
      Contexto: ${JSON.stringify(state)}
      Pergunta: "${question}"
      
      FOCO DA RESPOSTA:
      - Impacto nos pilares: Prazo, Custo e Escopo.
      - Riscos de governança gerados.
      - Recomendação de aprovação/rejeição.
      
      Seja direto e use bullet points se necessário. Português.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text || "Análise indisponível.";
  } catch (error) {
    console.error("Simulation Error:", error);
    return "Erro no processamento da consulta de governança.";
  }
};
