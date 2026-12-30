export type DestinationInput = {
  crop: string;
  quantity_kg: number;
  distance_km: number;
  market_price_per_kg: number;
  eta_hours: number;
  spoilage_rate_per_hour: number;
};

export type NetRealizationResult = DestinationInput & {
  gross_revenue: number;
  estimated_freight: number;
  market_fees: number;
  estimated_spoilage_cost: number;
  net_realization: number;
};

export function calculateNetRealization({
  crop,
  quantity_kg,
  distance_km,
  market_price_per_kg,
  eta_hours,
  spoilage_rate_per_hour,
}: DestinationInput): NetRealizationResult {
  const gross_revenue = market_price_per_kg * quantity_kg;
  const estimated_freight = distance_km * 15;
  const market_fees = gross_revenue * 0.015;
  const estimated_spoilage_cost =
    quantity_kg * eta_hours * spoilage_rate_per_hour * market_price_per_kg;
  const net_realization =
    gross_revenue - estimated_freight - market_fees - estimated_spoilage_cost;

  return {
    crop,
    quantity_kg,
    distance_km,
    market_price_per_kg,
    eta_hours,
    spoilage_rate_per_hour,
    gross_revenue,
    estimated_freight,
    market_fees,
    estimated_spoilage_cost,
    net_realization,
  };
}