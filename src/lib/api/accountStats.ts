import { api } from "../api";

export interface AccountStats {
  enrollments: {
    active: number;
    total: number;
  };
  transactions: {
    total: number;
    paid: number;
    totalAmount: number;
  };
}

/**
 * Get user account statistics
 */
export const getUserAccountStats = async (): Promise<AccountStats> => {
  // Add cache-busting parameter to prevent 304 Not Modified responses
  const timestamp = new Date().getTime();
  const response = await api.get<AccountStats>(
    `/account/stats?_t=${timestamp}`
  );

  // ApiClient returns { status: 'success', data: {...}, message: '...' }
  // We access response.data directly
  return (
    response.data || {
      enrollments: { active: 0, total: 0 },
      transactions: { total: 0, paid: 0, totalAmount: 0 },
    }
  );
};

export const accountStatsAPI = {
  getUserAccountStats,
};
