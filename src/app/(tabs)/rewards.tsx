// src/app/(tabs)/rewards.tsx

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getCashback, getReferrals } from '@/api/account';
import {
  claimAppDownloadReward,
  getAppDownloadReward,
  verifyAppDownloadReward,
} from '@/api/app-download-reward';
import { Button } from '@/components/button';
import { ErrorState, LoadingState } from '@/components/states';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { formatNaira } from '@/lib/format';
import { fontSize, radius, useColors } from '@/theme';

export default function RewardsScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const cashback = useQuery({ queryKey: ['cashback'], queryFn: getCashback });
  const referrals = useQuery({ queryKey: ['referrals'], queryFn: getReferrals });
  const appReward = useQuery({ queryKey: ['app-download-reward'], queryFn: getAppDownloadReward });
  const [selectedNetworkId, setSelectedNetworkId] = useState<string | null>(null);
  const reward = appReward.data?.reward;
  const needsNetwork = reward?.type === 'airtime' || reward?.type === 'data';
  const rewardTitle =
    reward?.type === 'cashback'
      ? 'Cashback'
      : reward?.type === 'wallet'
        ? 'Main wallet credit'
        : reward?.type === 'airtime'
          ? 'Airtime'
          : reward?.type === 'data'
              ? 'Data reward'
            : 'App reward';
  const rewardSummary =
    reward?.type === 'cashback' || reward?.type === 'wallet'
      ? reward.percentage
        ? `${reward.value}% ${reward.type === 'wallet' ? 'wallet credit' : 'cashback'} based on your qualifying purchase.`
        : `${formatNaira(reward.value)} ${reward.type === 'wallet' ? 'wallet credit' : 'cashback'}.`
      : reward?.type === 'airtime'
        ? `${formatNaira(reward.value)} airtime for your registered phone number.`
        : reward?.type === 'data'
          ? `A data plan for your registered phone number.`
          : 'Claim your app reward after verifying this app and completing a qualifying purchase.';
  const verifyReward = useMutation({
    mutationFn: verifyAppDownloadReward,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['app-download-reward'] }),
  });
  const claimReward = useMutation({
    mutationFn: claimAppDownloadReward,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['app-download-reward'] });
      void queryClient.invalidateQueries({ queryKey: ['cashback'] });
      void queryClient.invalidateQueries({ queryKey: ['balance'] });
    },
  });

  return (
    <SafeAreaView edges={['top']} style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={cashback.isRefetching || referrals.isRefetching || appReward.isRefetching}
            onRefresh={() => {
              void cashback.refetch();
              void referrals.refetch();
              void appReward.refetch();
            }}
          />
        }>
        <View style={styles.content}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
              Rewards
            </Text>
            <Text style={[styles.intro, { color: colors.textSecondary }]}>
              Cashback earned and rewards from inviting friends.
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeading}>
              <View style={[styles.icon, { backgroundColor: `${colors.primary}33` }]}>
                <SymbolView
                  tintColor={colors.text}
                  name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' }}
                  size={19}
                />
              </View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>{rewardTitle}</Text>
            </View>
            {appReward.isLoading ? (
              <LoadingState compact />
            ) : appReward.isError || !appReward.data ? (
              <ErrorState compact error={appReward.error} onRetry={() => void appReward.refetch()} />
            ) : Platform.OS !== 'android' ? (
              <Text style={[styles.detail, { color: colors.textSecondary }]}>
                The app reward is available in the Android app only.
              </Text>
            ) : !appReward.data.active ? (
              <Text style={[styles.detail, { color: colors.textSecondary }]}>
                The app reward is not active right now.
              </Text>
            ) : (
              <>
                <Text style={[styles.detail, { color: colors.textSecondary }]}>
                  {rewardSummary} Verify this app and make a successful in-app purchase to claim.
                </Text>
                {appReward.data.minimumPurchase > 0 && (
                  <Text style={[styles.detail, { color: colors.textSecondary }]}>
                    Qualifying purchases must be at least {formatNaira(appReward.data.minimumPurchase)}.
                  </Text>
                )}
                {needsNetwork && appReward.data.registeredPhone ? (
                  <Text style={[styles.detail, { color: colors.text }]}>
                    Registered number: {appReward.data.registeredPhone}
                  </Text>
                ) : needsNetwork && (
                  <Text style={[styles.detail, { color: colors.danger }]}>
                    Add a phone number to your profile before claiming.
                  </Text>
                )}
                {!appReward.data.installVerified && (
                  <Button
                    label="Verify this app"
                    variant="secondary"
                    loading={verifyReward.isPending}
                    onPress={() => verifyReward.mutate()}
                  />
                )}
                {appReward.data.installVerified && !appReward.data.hasQualifyingPurchase && (
                  <Text style={[styles.detail, { color: colors.textSecondary }]}>
                    Complete a successful purchase in the app, then return here to claim your reward.
                  </Text>
                )}
                {appReward.data.claim?.status === 'success' && (
                  <Text style={[styles.detail, { color: colors.success }]}>
                    Your {appReward.data.claim.rewardType} reward has been delivered.
                  </Text>
                )}
                {appReward.data.claim?.status === 'pending' && (
                  <Text style={[styles.detail, { color: colors.textSecondary }]}>
                    Your app reward is being confirmed.
                  </Text>
                )}
                {appReward.data.claim?.status === 'failed' && (
                  <Text style={[styles.detail, { color: colors.danger }]}>
                    The last delivery failed. You can try claiming again.
                  </Text>
                )}
                {appReward.data.canClaim && needsNetwork && (
                  <>
                    <Text style={[styles.detail, { color: colors.textSecondary }]}>
                      Confirm the network for your registered number:
                    </Text>
                    <View style={styles.networks}>
                      {appReward.data.networks.map((network) => {
                        const selected = selectedNetworkId === network.id;
                        return (
                          <Pressable
                            key={network.id}
                            accessibilityRole="radio"
                            accessibilityState={{ selected }}
                            onPress={() => setSelectedNetworkId(network.id)}
                            style={[
                              styles.networkOption,
                              {
                                borderColor: selected ? colors.primary : colors.border,
                                backgroundColor: selected ? `${colors.primary}22` : colors.surface,
                              },
                            ]}>
                            <Text style={[styles.networkText, { color: colors.text }]}>
                              {network.name}{network.rewardLabel ? ` · ${network.rewardLabel}` : ''}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    <Button
                      label={`Claim ${rewardTitle.toLowerCase()}`}
                      loading={claimReward.isPending}
                      disabled={!selectedNetworkId}
                      onPress={() => {
                        if (selectedNetworkId) claimReward.mutate(selectedNetworkId);
                      }}
                    />
                  </>
                )}
                {appReward.data.canClaim && !needsNetwork && (
                  <Button
                    label={`Claim ${rewardTitle.toLowerCase()}`}
                    loading={claimReward.isPending}
                    onPress={() => claimReward.mutate(undefined)}
                  />
                )}
                {appReward.data.claimedCount >= appReward.data.claimCap && !appReward.data.claim && (
                  <Text style={[styles.detail, { color: colors.textSecondary }]}>
                    All rewards in this campaign have been claimed.
                  </Text>
                )}
                {verifyReward.isError && (
                  <Text accessibilityRole="alert" style={[styles.detail, { color: colors.danger }]}>
                    {verifyReward.error instanceof Error
                      ? verifyReward.error.message
                      : 'Could not verify the app. Try again.'}
                  </Text>
                )}
                {claimReward.isError && (
                  <Text accessibilityRole="alert" style={[styles.detail, { color: colors.danger }]}>
                    {claimReward.error instanceof Error
                      ? claimReward.error.message
                      : 'Could not claim the reward. Try again.'}
                  </Text>
                )}
              </>
            )}
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeading}>
              <View style={[styles.icon, { backgroundColor: `${colors.success}1F` }]}>
                <SymbolView
                  tintColor={colors.success}
                  name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' }}
                  size={19}
                />
              </View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Cashback</Text>
            </View>
            {cashback.isLoading ? (
              <LoadingState compact />
            ) : cashback.isError || !cashback.data ? (
              <ErrorState compact error={cashback.error} onRetry={() => void cashback.refetch()} />
            ) : (
              <>
                <Text style={[styles.amount, { color: colors.text }]}>
                  {formatNaira(cashback.data.balance)}
                </Text>
                <Text style={[styles.detail, { color: colors.textSecondary }]}>
                  {cashback.data.settings.enabled
                    ? `${cashback.data.history.length} cashback activities`
                    : 'Cashback is not active right now.'}
                </Text>
                <Button
                  label="View cashback"
                  variant="secondary"
                  onPress={() => router.push('/cashback')}
                />
              </>
            )}
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeading}>
              <View style={[styles.icon, { backgroundColor: `${colors.primary}33` }]}>
                <SymbolView
                  tintColor={colors.text}
                  name={{ ios: 'person.2.fill', android: 'group', web: 'group' }}
                  size={19}
                />
              </View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Referrals</Text>
            </View>
            {referrals.isLoading ? (
              <LoadingState compact />
            ) : referrals.isError || !referrals.data ? (
              <ErrorState compact error={referrals.error} onRetry={() => void referrals.refetch()} />
            ) : (
              <>
                <Text style={[styles.detail, { color: colors.textSecondary }]}>
                  Your referral code
                </Text>
                <Text
                  accessibilityLabel={`Your referral code is ${referrals.data.code.split('').join(' ')}`}
                  style={[styles.code, { color: colors.text }]}>
                  {referrals.data.code}
                </Text>
                <Text style={[styles.detail, { color: colors.textSecondary }]}>
                  {referrals.data.invited} invited · {referrals.data.rewarded} rewarded ·{' '}
                  {formatNaira(referrals.data.earned)} earned
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="View referrals and share your code"
                  onPress={() => router.push('/referrals')}
                  style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
                  <Text style={[styles.linkText, { color: colors.text }]}>View referrals</Text>
                  <SymbolView
                    tintColor={colors.textSecondary}
                    name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                    size={12}
                  />
                </Pressable>
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Math.floor((BottomTabInset + Spacing.one) / 2),
  },
  content: { width: '100%', maxWidth: MaxContentWidth, gap: 12 },
  heading: { gap: 4 },
  title: { fontSize: fontSize.xl, fontWeight: '700' },
  intro: { fontSize: fontSize.base, lineHeight: 20 },
  card: { borderWidth: 1, borderRadius: radius + 4, padding: 16, gap: 10 },
  cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: fontSize.lg, fontWeight: '700' },
  amount: { fontSize: fontSize.xl, fontWeight: '700', fontVariant: ['tabular-nums'] },
  code: { fontSize: fontSize.xl, fontWeight: '700', letterSpacing: 2 },
  detail: { fontSize: fontSize.sm + 1, lineHeight: 20 },
  state: { minHeight: 44, justifyContent: 'center', gap: 8 },
  error: { fontSize: fontSize.base },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkText: { fontSize: fontSize.base, fontWeight: '700' },
  networks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  networkOption: { minHeight: 42, justifyContent: 'center', borderWidth: 1.5, borderRadius: radius, paddingHorizontal: 14 },
  networkText: { fontSize: fontSize.base, fontWeight: '600' },
  pressed: { opacity: 0.85 },
});
