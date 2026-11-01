// src/features/simulation/simulationEngine.ts

export type CategoryType = 'PROTEIN' | 'PRODUCE' | 'CARBS' | 'PANTRY' | 'PACKAGING';

export interface CategoryCostItem {
  id: CategoryType;
  name: string;
  baseCost: number;      
  deltaPercent: number;  
}

export interface SimulationInputs {
  items: CategoryCostItem[];
  totalRevenue: number;          
  laborCost: number;             
  fixedOverhead: number;         
  targetFoodCostPercent: number; 
}

export interface CategoryImpact {
  id: CategoryType;
  name: string;
  costDifference: number;     
  impactOnFoodCost: number;   
}

export interface SimulationResult {
  totalBaseFoodCost: number;
  totalSimulatedFoodCost: number;
  foodCostPercent: number;
  grossProfit: number;
  netProfit: number;
  netMarginPercent: number;
  warningLevel: 'SAFE' | 'WARNING' | 'CRITICAL';
  impacts: CategoryImpact[];
}

const safeRound = (value: number, decimals: number = 0): number => {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export const simulateFoodCost = (inputs: SimulationInputs): SimulationResult => {
  const { items, totalRevenue, laborCost, fixedOverhead, targetFoodCostPercent } = inputs;

  const totalBaseFoodCost = items.reduce((sum, item) => sum + item.baseCost, 0);
  let totalSimulatedFoodCost = 0;
  const impacts: CategoryImpact[] = [];

  items.forEach((item) => {
    const simCost = item.baseCost * (1 + item.deltaPercent / 100);
    totalSimulatedFoodCost += simCost;
    const costDifference = simCost - item.baseCost;
    
    const impactOnFoodCost = totalRevenue > 0 ? (costDifference / totalRevenue) * 100 : 0;

    impacts.push({
      id: item.id,
      name: item.name,
      costDifference: safeRound(costDifference, 0),
      impactOnFoodCost: safeRound(impactOnFoodCost, 2),
    });
  });

  impacts.sort((a, b) => b.impactOnFoodCost - a.impactOnFoodCost);

  const foodCostPercent = totalRevenue > 0 ? (totalSimulatedFoodCost / totalRevenue) * 100 : 0;
  const grossProfit = totalRevenue - totalSimulatedFoodCost;
  const netProfit = grossProfit - laborCost - fixedOverhead;
  const netMarginPercent = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  let warningLevel: 'SAFE' | 'WARNING' | 'CRITICAL' = 'SAFE';
  if (foodCostPercent > targetFoodCostPercent) {
    warningLevel = 'CRITICAL';
  } else if (foodCostPercent > targetFoodCostPercent * 0.95) {
    warningLevel = 'WARNING';
  }

  return {
    totalBaseFoodCost: safeRound(totalBaseFoodCost, 0),
    totalSimulatedFoodCost: safeRound(totalSimulatedFoodCost, 0),
    foodCostPercent: safeRound(foodCostPercent, 2),
    grossProfit: safeRound(grossProfit, 0),
    netProfit: safeRound(netProfit, 0),
    netMarginPercent: safeRound(netMarginPercent, 2),
    warningLevel,
    impacts
  };
};