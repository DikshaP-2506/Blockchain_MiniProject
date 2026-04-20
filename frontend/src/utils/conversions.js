/**
 * Utility for handling currency conversions between INR (Rs) and ETH.
 * Using a fixed rate for stability in mini-project demo.
 */

const ETH_TO_INR_RATE = 250000;

export const rsToEth = (rs) => {
  if (!rs) return "0";
  return (parseFloat(rs) / ETH_TO_INR_RATE).toFixed(6);
};

export const ethToRs = (eth) => {
  if (!eth) return "0";
  return Math.round(parseFloat(eth) * ETH_TO_INR_RATE);
};

export const formatRs = (val) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(val);
};
