import { plans, formatPlanPrice } from '../src/features/plans/plans';

test('monthly reference prices and web annual prices stay consistent', () => {
  expect(plans.map(plan => plan.monthly)).toEqual([0, 10000, 20000, 40000]);
  expect(plans.map(plan => plan.yearly)).toEqual([0, 96000, 192000, 384000]);
  expect(formatPlanPrice(plans[1], 'monthly')).toBe('₦10,000');
  expect(formatPlanPrice(plans[1], 'yearly')).toBe('₦96,000');
  expect(plans.filter(plan => plan.featured).map(plan => plan.id)).toEqual([
    'growth',
  ]);
});
