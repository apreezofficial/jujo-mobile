/* "₦12,000" for money goals, plain numbers for everything else. */
export const formatGoalValue = (value: number, metric: string) =>
  `${metric === 'revenue_ngn' ? '₦' : ''}${value.toLocaleString('en-NG')}`;
