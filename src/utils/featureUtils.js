export const DEFAULT_GLOBAL_DEFAULTS = {
  quantityField: false,
  subLists: true,
  splitCalculator: false,
  budgetHistory: true,
  budgetRollover: true,
}

export const FEATURE_LABELS = {
  quantityField: 'Quantity field',
  subLists: 'Sub-lists',
  splitCalculator: 'Split calculator',
  budgetHistory: 'Budget history',
  budgetRollover: 'Budget rollover',
}

export const FEATURE_DESCRIPTIONS = {
  quantityField: 'Add a quantity multiplier to each item',
  subLists: 'Allow lists to be nested inside other lists',
  splitCalculator: 'Divide a list total among multiple people',
  budgetHistory: 'Save completed lists as records',
  budgetRollover: 'Carry remaining balance to a new list on completion',
}

export function isFeatureEnabled(featureName, list, globalDefaults) {
  if (!list) return globalDefaults[featureName]
  const override = list.featureOverrides ? list.featureOverrides[featureName] : null
  if (override !== null) return override
  return globalDefaults[featureName]
}

export function getFeatureDisplayValue(featureName, list, globalDefaults) {
  const globalValue = globalDefaults[featureName]
  const override = list.featureOverrides ? list.featureOverrides[featureName] : null
  const isCustom = override !== null
  const displayValue = isCustom ? override : globalValue
  return { displayValue, isCustom, globalValue }
}
