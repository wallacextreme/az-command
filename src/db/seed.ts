import {
  addDays,
  addMonths,
  getYearMonth,
  toLocalDateStr,
  toLocalIsoWithTime,
} from '../core/dates';
import type {
  CallOutcome,
  CallRecord,
  CallType,
  CashControl,
  Client,
  DailyHuddle,
  Delivery,
  Goal,
  LossReason,
  PaymentMethod,
  Quote,
  QuoteStatus,
  Sale,
  SalesChannel,
} from '../core/types';
import { db } from './schema';

const USER_CLEARED_KEY = 'az_command_user_cleared';

export const DEMO_SELLERS = ['Carlos Eduardo', 'Fernanda Lima', 'Ricardo Alves', 'Juliana Rocha'] as const;
export const DEMO_COURIERS = ['Tiago Motos', 'Marcelo Express', 'Bruno Flash'] as const;
export const DEMO_CAMPAIGNS = ['Freios & Pastilhas', 'Combo Óleo + Filtro', 'Suspensão Pro'] as const;

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[idx] as T;
}

export async function clearAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.clients,
      db.sales,
      db.quotes,
      db.calls,
      db.deliveries,
      db.goals,
      db.dailyHuddles,
      db.cashControl,
    ],
    async () => {
      await Promise.all([
        db.clients.clear(),
        db.sales.clear(),
        db.quotes.clear(),
        db.calls.clear(),
        db.deliveries.clear(),
        db.goals.clear(),
        db.dailyHuddles.clear(),
        db.cashControl.clear(),
      ]);
    },
  );
  localStorage.setItem(USER_CLEARED_KEY, '1');
}

export async function ensureInitialSeed(): Promise<boolean> {
  const count = await db.clients.count();
  const userCleared = localStorage.getItem(USER_CLEARED_KEY) === '1';
  if (count === 0 && !userCleared) {
    await seedDemoData(new Date());
    return true;
  }
  return false;
}

export async function seedDemoData(now: Date = new Date()): Promise<void> {
  await clearAllData();
  localStorage.removeItem(USER_CLEARED_KEY);

  const rng = createRng(20261220);
  const today = toLocalDateStr(now);
  const currentMonth = getYearMonth(today);
  const prevMonth = getYearMonth(addMonths(today, -1));

  const clientSeeds: Array<Omit<Client, 'id'>> = [
    {
      name: 'Auto Center Vitória',
      contactName: 'Roberto Mendes',
      phoneWhatsApp: '11991234501',
      region: 'Av. Brasil',
      tier: 'A',
      status: 'ATIVO',
      monthlyGoal: 18500,
      notes: 'Frota leve e utilitários. Prioriza entrega abaixo de 40 min.',
      createdAt: addDays(today, -420),
    },
    {
      name: 'Mecânica do Alemão',
      contactName: 'Klaus Schneider',
      phoneWhatsApp: '11991234502',
      region: 'Centro',
      tier: 'A',
      status: 'ATIVO',
      monthlyGoal: 16000,
      notes: 'Especialista em linha alemã e freios.',
      createdAt: addDays(today, -500),
    },
    {
      name: 'Oficina Procar Turbo',
      contactName: 'Sandro Costa',
      phoneWhatsApp: '11991234503',
      region: 'Zona Leste',
      tier: 'A',
      status: 'EM_QUEDA',
      monthlyGoal: 15000,
      notes: 'Reclamou de falta de pastilha traseira no mês passado.',
      createdAt: addDays(today, -390),
      racActionPlan: 'Enviar tabela promocional de Freios & Pastilhas e agendar visita técnica com Carlos.',
      racDueDate: addDays(today, 2),
    },
    {
      name: 'Garage 77 Bosch Service',
      contactName: 'Patrícia Moura',
      phoneWhatsApp: '11991234504',
      region: 'Vila Nova',
      tier: 'A',
      status: 'ATIVO',
      monthlyGoal: 14500,
      notes: 'Compra forte de injeção eletrônica e filtros.',
      createdAt: addDays(today, -360),
    },
    {
      name: 'Box Prime Suspensões',
      contactName: 'Diego Ferreira',
      phoneWhatsApp: '11991234505',
      region: 'Av. Brasil',
      tier: 'A',
      status: 'EM_QUEDA',
      monthlyGoal: 13500,
      notes: 'Concorrente oferecendo prazo de 45 dias em amortecedores.',
      createdAt: addDays(today, -330),
      racActionPlan: 'Negociar condição especial faturada 28/42 dias para combo Suspensão Pro.',
      racDueDate: addDays(today, 1),
    },
    {
      name: 'Retífica São Jorge',
      contactName: 'Jorge Batista',
      phoneWhatsApp: '11991234506',
      region: 'Distrito Industrial',
      tier: 'B',
      status: 'ATIVO',
      monthlyGoal: 9800,
      notes: 'Pedidos recorrentes de juntas, correias e bombas.',
      createdAt: addDays(today, -300),
    },
    {
      name: 'Auto Elétrica Relâmpago',
      contactName: 'Marcos Túlio',
      phoneWhatsApp: '11991234507',
      region: 'Centro',
      tier: 'B',
      status: 'ATIVO',
      monthlyGoal: 8500,
      notes: 'Baterias, alternadores e lâmpadas LED.',
      createdAt: addDays(today, -280),
    },
    {
      name: 'Pit Stop Avenida',
      contactName: 'Lucas Andrade',
      phoneWhatsApp: '11991234508',
      region: 'Av. Brasil',
      tier: 'B',
      status: 'RAC_INATIVO',
      monthlyGoal: 9000,
      notes: 'Sem compras nos últimos 18 dias. Gerente trocou comprador.',
      createdAt: addDays(today, -450),
      racActionPlan: 'Ligar para novo comprador, apresentar SLA 40 min e liberar 5% na 1ª recompra.',
      racDueDate: today,
    },
    {
      name: 'Centro Automotivo Real',
      contactName: 'André Vieira',
      phoneWhatsApp: '11991234509',
      region: 'Zona Sul',
      tier: 'B',
      status: 'ATIVO',
      monthlyGoal: 9200,
      notes: 'Excelente aceitação de cross-sell em aditivos.',
      createdAt: addDays(today, -260),
    },
    {
      name: 'Master Freios Express',
      contactName: 'Gustavo Nogueira',
      phoneWhatsApp: '11991234510',
      region: 'Zona Leste',
      tier: 'B',
      status: 'EM_QUEDA',
      monthlyGoal: 8800,
      notes: 'Teve 2 atrasos de motoboy na quinzena anterior.',
      createdAt: addDays(today, -240),
      racActionPlan: 'Priorizar despacho com Tiago Motos e confirmar entrega via WhatsApp.',
      racDueDate: addDays(today, 3),
    },
    {
      name: 'Oficina Irmãos Silva',
      contactName: 'Paulo Silva',
      phoneWhatsApp: '11991234511',
      region: 'Vila Nova',
      tier: 'C',
      status: 'ATIVO',
      monthlyGoal: 4500,
      notes: 'Compra via balcão e telefone pela manhã.',
      createdAt: addDays(today, -210),
    },
    {
      name: 'Rápida Troca de Óleo',
      contactName: 'Tiago Ramos',
      phoneWhatsApp: '11991234512',
      region: 'Zona Sul',
      tier: 'B',
      status: 'ATIVO',
      monthlyGoal: 7600,
      notes: 'Cliente fiel do Combo Óleo + Filtro.',
      createdAt: addDays(today, -200),
    },
    {
      name: 'Mecânica Dois Irmãos',
      contactName: 'Edson Pereira',
      phoneWhatsApp: '11991234513',
      region: 'Centro',
      tier: 'C',
      status: 'RAC_INATIVO',
      monthlyGoal: 5200,
      notes: 'Queda brusca após perda de orçamento por preço.',
      createdAt: addDays(today, -380),
      racActionPlan: 'Oferecer linha econômica de pastilhas/discos e acompanhar na rotina 10/10.',
      racDueDate: addDays(today, 1),
    },
    {
      name: 'Torque & Cia Multimarcas',
      contactName: 'Camila Duarte',
      phoneWhatsApp: '11991234514',
      region: 'Distrito Industrial',
      tier: 'C',
      status: 'ATIVO',
      monthlyGoal: 5000,
      notes: 'Bom potencial para subir para Curva B.',
      createdAt: addDays(today, -150),
    },
    {
      name: 'Auto Service Horizonte',
      contactName: 'Fábio Lopes',
      phoneWhatsApp: '11991234515',
      region: 'Zona Leste',
      tier: 'C',
      status: 'PROSPECT',
      monthlyGoal: 4000,
      notes: 'Indicação do Box Prime. Primeiro orçamento pendente.',
      createdAt: addDays(today, -22),
    },
    {
      name: 'Clínica do Motor Express',
      contactName: 'Renato Dias',
      phoneWhatsApp: '11991234516',
      region: 'Zona Sul',
      tier: 'C',
      status: 'EM_QUEDA',
      monthlyGoal: 6000,
      notes: 'Diminuiu frequência de pedidos de suspensão.',
      createdAt: addDays(today, -190),
      racActionPlan: 'Checar giro de buchas e pivôs e enviar oferta semanal no WhatsApp.',
      racDueDate: addDays(today, 4),
    },
  ];

  const clientIds = (await db.clients.bulkAdd(clientSeeds, { allKeys: true })) as number[];

  const channels: readonly SalesChannel[] = ['WHATSAPP', 'WHATSAPP', 'WHATSAPP', 'TELEFONE', 'BALCAO', 'EXTERNO'];
  const payments: readonly PaymentMethod[] = ['PIX', 'PIX', 'FATURADO', 'FATURADO', 'CARTAO', 'DINHEIRO'];
  const lossReasons: readonly LossReason[] = [
    'PRECO',
    'PRECO',
    'SEM_ESTOQUE',
    'PRAZO_ENTREGA',
    'SEM_RETORNO',
    'OUTRO',
  ];

  const salesToAdd: Array<Omit<Sale, 'id'>> = [];
  const quotesToAdd: Array<Omit<Quote, 'id'>> = [];
  const callsToAdd: Array<Omit<CallRecord, 'id'>> = [];

  // Gerar vendas e orçamentos nos últimos 95 dias
  for (let dayOffset = 94; dayOffset >= 0; dayOffset -= 1) {
    const ymd = addDays(today, -dayOffset);
    const weekday = new Date(`${ymd}T12:00:00`).getDay();
    if (weekday === 0) continue; // Domingo fechado

    const baseCount = dayOffset === 0 ? 7 : weekday === 6 ? 2 : 3 + Math.floor(rng() * 3);

    for (let i = 0; i < baseCount; i += 1) {
      const clientIdx = Math.floor(rng() * clientSeeds.length);
      const client = clientSeeds[clientIdx]!;
      const clientId = clientIds[clientIdx]!;

      // Simular queda realista nas contas EM_QUEDA e RAC_INATIVO nos últimos 28 dias
      if (client.status === 'RAC_INATIVO' && dayOffset < 20) continue;
      if (client.status === 'EM_QUEDA' && dayOffset < 25 && rng() < 0.62) continue;
      if (client.status === 'PROSPECT' && dayOffset > 12) continue;

      const tierMult = client.tier === 'A' ? 1.45 : client.tier === 'B' ? 1.0 : 0.62;
      const baseValue = (320 + rng() * 1450) * tierMult;
      const totalValue = Math.round(baseValue * 100) / 100;
      const hasCrossSell = rng() < (client.tier === 'A' ? 0.44 : 0.31);
      const crossSellValue = hasCrossSell
        ? Math.round((totalValue * (0.14 + rng() * 0.14)) * 100) / 100
        : 0;
      const campaignTag = rng() < 0.42 ? pick(DEMO_CAMPAIGNS, rng) : '';
      const hour = 8 + Math.floor(rng() * 9);
      const min = Math.floor(rng() * 59);

      salesToAdd.push({
        clientId,
        sellerName: pick(DEMO_SELLERS, rng),
        date: toLocalIsoWithTime(ymd, hour, min),
        channel: pick(channels, rng),
        totalValue,
        itemsCount: 2 + Math.floor(rng() * 9),
        hasCrossSell,
        crossSellValue,
        campaignTag,
        paymentMethod: pick(payments, rng),
      });
    }

    // Orçamentos
    const quoteCount = dayOffset === 0 ? 6 : weekday === 6 ? 2 : 2 + Math.floor(rng() * 3);
    for (let q = 0; q < quoteCount; q += 1) {
      const clientIdx = Math.floor(rng() * clientSeeds.length);
      const clientId = clientIds[clientIdx]!;
      const client = clientSeeds[clientIdx]!;
      const tierMult = client.tier === 'A' ? 1.35 : client.tier === 'B' ? 0.95 : 0.6;
      const estimatedValue = Math.round((400 + rng() * 1900) * tierMult * 100) / 100;
      const channel: SalesChannel = rng() < 0.68 ? 'WHATSAPP' : pick(channels, rng);

      let status: QuoteStatus = 'FECHADO';
      const roll = rng();
      if (dayOffset <= 2 && roll < 0.45) {
        status = 'ABERTO';
      } else if (roll < 0.42) {
        status = 'PERDIDO';
      }

      const isLateWa = rng() < 0.24;
      const whatsappResponseMinutes =
        channel === 'WHATSAPP'
          ? isLateWa
            ? Math.round((6 + rng() * 11) * 10) / 10
            : Math.round((1 + rng() * 3.8) * 10) / 10
          : 0;

      const hour = 8 + Math.floor(rng() * 9);
      const min = Math.floor(rng() * 59);
      const lossReason = status === 'PERDIDO' ? pick(lossReasons, rng) : undefined;

      quotesToAdd.push({
        clientId,
        sellerName: pick(DEMO_SELLERS, rng),
        date: toLocalIsoWithTime(ymd, hour, min),
        channel,
        estimatedValue,
        status,
        lossReason,
        whatsappResponseMinutes,
        notes:
          status === 'ABERTO'
            ? 'Aguardando aprovação do cliente para envio imediato.'
            : status === 'PERDIDO'
              ? `Motivo registrado: ${lossReason ?? 'OUTRO'}.`
              : 'Pedido aprovado e encaminhado para separação.',
      });
    }
  }

  // Adicionar histórico equivalente do ANO ANTERIOR (mesmo trimestre/mês -12 meses) para Comps YoY
  for (let dayOffset = 45; dayOffset >= 0; dayOffset -= 1) {
    const ymd = addDays(addMonths(today, -12), -dayOffset);
    const weekday = new Date(`${ymd}T12:00:00`).getDay();
    if (weekday === 0) continue;

    const count = weekday === 6 ? 1 : 2 + Math.floor(rng() * 2);
    for (let i = 0; i < count; i += 1) {
      const clientIdx = Math.floor(rng() * Math.min(14, clientSeeds.length));
      const client = clientSeeds[clientIdx]!;
      const clientId = clientIds[clientIdx]!;
      const tierMult = client.tier === 'A' ? 1.38 : client.tier === 'B' ? 0.95 : 0.6;
      // Oficinas EM_QUEDA vendiam mais no ano passado
      const racBoost = client.status === 'EM_QUEDA' || client.status === 'RAC_INATIVO' ? 1.45 : 0.92;
      const totalValue = Math.round((310 + rng() * 1300) * tierMult * racBoost * 100) / 100;
      const hasCrossSell = rng() < 0.28;

      salesToAdd.push({
        clientId,
        sellerName: pick(DEMO_SELLERS, rng),
        date: toLocalIsoWithTime(ymd, 9 + Math.floor(rng() * 8), Math.floor(rng() * 59)),
        channel: pick(channels, rng),
        totalValue,
        itemsCount: 2 + Math.floor(rng() * 7),
        hasCrossSell,
        crossSellValue: hasCrossSell ? Math.round(totalValue * 0.16 * 100) / 100 : 0,
        campaignTag: rng() < 0.3 ? pick(DEMO_CAMPAIGNS, rng) : '',
        paymentMethod: pick(payments, rng),
      });
    }
  }

  // Garantir vendas recentes de reforço para Top Oficinas e quedas visíveis
  const extraTopIndices = [0, 1, 3];
  for (const idx of extraTopIndices) {
    salesToAdd.push({
      clientId: clientIds[idx]!,
      sellerName: DEMO_SELLERS[idx % DEMO_SELLERS.length]!,
      date: toLocalIsoWithTime(today, 9 + idx, 15),
      channel: 'WHATSAPP',
      totalValue: 1850 + idx * 320,
      itemsCount: 8,
      hasCrossSell: true,
      crossSellValue: 410,
      campaignTag: DEMO_CAMPAIGNS[0],
      paymentMethod: 'FATURADO',
    });
  }

  // Garantir compras maiores no período anterior para oficinas EM_QUEDA/RAC_INATIVO (Alerta RAC)
  const prevAnchor = addDays(today, -32);
  for (const idx of [2, 4, 7, 9, 12]) {
    for (let k = 0; k < 2; k += 1) {
      salesToAdd.push({
        clientId: clientIds[idx]!,
        sellerName: pick(DEMO_SELLERS, rng),
        date: toLocalIsoWithTime(addDays(prevAnchor, -k * 5), 10 + k, 20),
        channel: 'WHATSAPP',
        totalValue: 2600 + k * 550,
        itemsCount: 10,
        hasCrossSell: k === 0,
        crossSellValue: k === 0 ? 390 : 0,
        campaignTag: DEMO_CAMPAIGNS[2],
        paymentMethod: 'FATURADO',
      });
    }
  }

  const saleIds = (await db.sales.bulkAdd(salesToAdd, { allKeys: true })) as number[];
  await db.quotes.bulkAdd(quotesToAdd);

  // Entregas vinculadas às vendas recentes (últimos 95 dias)
  const deliveriesToAdd: Array<Omit<Delivery, 'id'>> = [];
  const returnReasons = ['Referência incorreta no catálogo', 'Ano/modelo divergente', 'Peça com avaria na caixa'];
  for (let i = 0; i < salesToAdd.length; i += 1) {
    const sale = salesToAdd[i]!;
    if (sale.channel === 'BALCAO') continue;
    const saleDate = sale.date.slice(0, 10);
    if (saleDate < addDays(today, -90)) continue;
    if (rng() > 0.72 && saleDate !== today) continue;

    const dispatched = new Date(sale.date);
    const targetMinutes = 45;
    const isDelayed = rng() < 0.21;
    const actualMinutes = isDelayed
      ? Math.round(48 + rng() * 34)
      : Math.round(18 + rng() * 25);
    const delivered = new Date(dispatched.getTime() + actualMinutes * 60_000);
    const wrongPart = rng() < 0.08;

    deliveriesToAdd.push({
      saleId: saleIds[i],
      clientId: sale.clientId,
      courierName: pick(DEMO_COURIERS, rng),
      dispatchedAt: dispatched.toISOString(),
      deliveredAt: delivered.toISOString(),
      targetMinutes,
      actualMinutes,
      isDelayed,
      correctPartFirstTime: !wrongPart,
      returnReason: wrongPart ? pick(returnReasons, rng) : undefined,
    });
  }
  await db.deliveries.bulkAdd(deliveriesToAdd);

  // Rotina 10/10 — 7 ligações feitas HOJE + histórico dos últimos 20 dias
  const callTypes: readonly CallType[] = ['ROTINA_10_10', 'RAC_RECUPERACAO', 'POS_VENDA', 'PROSPECCAO'];
  const callOutcomes: readonly CallOutcome[] = [
    'ORCAMENTO_GERADO',
    'VENDA_FECHADA',
    'SEM_DEMANDA_HOJE',
    'NAO_ATENDEU',
    'REAGENDADO',
  ];

  // 7 ligações hoje para mostrar progresso 7 / 10
  for (let i = 0; i < 7; i += 1) {
    const clientIdx = [0, 1, 3, 5, 6, 8, 11][i]!;
    callsToAdd.push({
      clientId: clientIds[clientIdx]!,
      date: toLocalIsoWithTime(today, 8 + Math.floor(i / 2), (i * 13) % 55),
      type: i === 2 ? 'POS_VENDA' : 'ROTINA_10_10',
      outcome: pick(callOutcomes, rng),
      nextActionDate: addDays(today, 3),
      notes: 'Contato realizado na rotina matinal de giro rápido.',
    });
  }

  for (let dayOffset = 1; dayOffset <= 24; dayOffset += 1) {
    const ymd = addDays(today, -dayOffset);
    const weekday = new Date(`${ymd}T12:00:00`).getDay();
    if (weekday === 0) continue;
    const count = weekday === 6 ? 2 : 3 + Math.floor(rng() * 3);
    for (let c = 0; c < count; c += 1) {
      const clientIdx = Math.floor(rng() * clientSeeds.length);
      callsToAdd.push({
        clientId: clientIds[clientIdx]!,
        date: toLocalIsoWithTime(ymd, 9 + c * 2, 10 + Math.floor(rng() * 40)),
        type: pick(callTypes, rng),
        outcome: pick(callOutcomes, rng),
        nextActionDate: rng() < 0.5 ? addDays(ymd, 4) : undefined,
        notes: 'Follow-up comercial de carteira B2B.',
      });
    }
  }
  await db.calls.bulkAdd(callsToAdd);

  // Metas (LOJA, VENDEDOR, CAMPANHA) — mês atual e mês anterior
  const goalsToAdd: Array<Omit<Goal, 'id'>> = [];
  for (const period of [currentMonth, prevMonth]) {
    goalsToAdd.push({
      period,
      scope: 'LOJA',
      targetName: 'AZ-COMMAND Matriz',
      revenueGoal: period === currentMonth ? 145000 : 138000,
      conversionGoalPct: 58,
      crossSellGoalPct: 40,
      callsDailyGoal: 10,
      maxWhatsappSlaMin: 5,
      maxDeliverySlaMin: 45,
    });
    for (const seller of DEMO_SELLERS) {
      goalsToAdd.push({
        period,
        scope: 'VENDEDOR',
        targetName: seller,
        revenueGoal: period === currentMonth ? 38000 : 35000,
        conversionGoalPct: 58,
        crossSellGoalPct: 40,
        callsDailyGoal: 10,
        maxWhatsappSlaMin: 5,
        maxDeliverySlaMin: 45,
      });
    }
    for (const campaign of DEMO_CAMPAIGNS) {
      goalsToAdd.push({
        period,
        scope: 'CAMPANHA',
        targetName: campaign,
        revenueGoal: campaign === 'Freios & Pastilhas' ? 32000 : 24000,
        conversionGoalPct: 60,
        crossSellGoalPct: 45,
        callsDailyGoal: 5,
        maxWhatsappSlaMin: 5,
        maxDeliverySlaMin: 45,
      });
    }
  }
  await db.goals.bulkAdd(goalsToAdd);

  // Alinhamentos diários (Daily Huddles)
  const huddlesToAdd: Array<Omit<DailyHuddle, 'id'>> = [
    {
      date: addDays(today, -1),
      shift: 'FIM_DIA',
      revenueSoFar: 5820,
      gapToGoal: 0,
      priorityClients: ['Oficina Procar Turbo', 'Pit Stop Avenida', 'Box Prime Suspensões'],
      blockers: 'Ruptura temporária de pastilha dianteira linha hatch.',
      actionPlan: 'Repor estoque às 08h e ligar primeiro para contas em queda RAC.',
    },
    {
      date: today,
      shift: 'MEIO_DIA',
      revenueSoFar: 3420,
      gapToGoal: 2150,
      priorityClients: ['Pit Stop Avenida', 'Oficina Procar Turbo', 'Box Prime Suspensões'],
      blockers: 'Dois orçamentos aguardando retorno de frete expresso.',
      actionPlan: 'Fechar orçamentos abertos até 15h e completar as 3 ligações 10/10 restantes.',
    },
  ];
  await db.dailyHuddles.bulkAdd(huddlesToAdd);

  // Controle de caixa dos últimos 5 dias
  const cashToAdd: Array<Omit<CashControl, 'id'>> = [];
  for (let d = 4; d >= 0; d -= 1) {
    const ymd = addDays(today, -d);
    const openingBalance = 650;
    const cashIn = Math.round((420 + rng() * 680) * 100) / 100;
    const pixIn = Math.round((1300 + rng() * 1600) * 100) / 100;
    const cardIn = Math.round((950 + rng() * 1200) * 100) / 100;
    const invoicedIn = Math.round((1800 + rng() * 2100) * 100) / 100;
    const withdrawals = d % 2 === 0 ? 250 : 150;
    const expected = openingBalance + cashIn - withdrawals;
    const divergenceValue = d === 2 ? -15 : 0;
    cashToAdd.push({
      date: ymd,
      openingBalance,
      cashIn,
      pixIn,
      cardIn,
      invoicedIn,
      withdrawals,
      closingBalance: Math.round((expected + divergenceValue) * 100) / 100,
      divergenceValue,
      notes: divergenceValue === 0 ? 'Caixa conferido sem divergência.' : 'Diferença de troco em ajuste.',
    });
  }
  await db.cashControl.bulkAdd(cashToAdd);
}
