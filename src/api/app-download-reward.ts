import { api } from './client';

export type AppDownloadRewardStatus = {
  active: boolean;
  endsAt: string | null;
  minimumPurchase: number;
  reward: {
    type: 'cashback' | 'wallet' | 'airtime' | 'data';
    value: number;
    percentage: boolean;
    dataSizeMb: number;
  };
  claimedCount: number;
  claimCap: number;
  installVerified: boolean;
  hasQualifyingPurchase: boolean;
  registeredPhone: string | null;
  networks: { id: string; name: string; rewardLabel?: string }[];
  claim: {
    transactionId: string | null;
    networkId: string | null;
    rewardType: 'cashback' | 'wallet' | 'airtime' | 'data';
    amount: number | null;
    status: 'pending' | 'success' | 'failed';
    createdAt: string;
  } | null;
  canClaim: boolean;
};

export type AppDownloadRewardClaimResult = {
  transactionId: string | null;
  status: 'pending' | 'success' | 'failed';
  message: string;
};

export const getAppDownloadReward = () =>
  api.get<AppDownloadRewardStatus>('/rewards/app-download/status');

export const verifyAppDownloadReward = () =>
  api.postWithAppCheck<{ verified: boolean; verifiedAt: string }>('/rewards/app-download/verify');

export const claimAppDownloadReward = (networkId?: string) =>
  api.postWithAppCheck<AppDownloadRewardClaimResult>(
    '/rewards/app-download/claim',
    networkId ? { networkId } : {},
  );
