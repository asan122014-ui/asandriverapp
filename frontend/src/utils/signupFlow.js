export function signupHistoryStep(state, flow) {
  const record = state?.captainSignup;
  return record?.flow === flow && Number.isInteger(record.step) && record.step >= 1 && record.step <= 7 ? record.step : 0;
}
export function signupHistoryState(flow, step) { return { captainSignup: { flow, step } }; }
export function canAdvanceSignup(currentStep, nextStep) {
  return Number.isInteger(nextStep) && nextStep >= 1 && nextStep <= 7 && nextStep === currentStep + 1;
}