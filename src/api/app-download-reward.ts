import { api } from './client';

export type AppDownloadRewardStatus = {
  active: boolean;
  endsAt: string | null;
  claimedCount: number;
  claimCap: number;
  installVerified: boolean;
  hasQualifyingPurchase: boolean;
  registeredPhone: string | null;
  networks: { id: string; name: string }[];
  claim: {
    transactionId: string;
    networkId: string;
    status: 'pending' | 'success' | 'failed';
    createdAt: string;
  } | null;
  canClaim: boolean;
};

export type AppDownloadRewardClaimResult = {
  transactionId: string;
  status: 'pending' | 'success' | 'failed';
  message: string;
};

export const getAppDownloadReward = () =>
  api.get<AppDownloadRewardStatus>('/rewards/app-download/status');

export const verifyAppDownloadReward = () =>
  api.postWithAppCheck<{ verified: boolean; verifiedAt: string }>('/rewards/app-download/verify');

export const claimAppDownloadReward = (networkId: string) =>
  api.postWithAppCheck<AppDownloadRewardClaimResult>('/rewards/app-download/claim', { networkId });
