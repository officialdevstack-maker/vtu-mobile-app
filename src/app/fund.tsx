import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createPermanentAccount, getBalance, getFunding } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { FundingProvider } from '@/api/types';
import { AccountCard } from '@/components/account-card';
import { Button } from '@/components/button';
import { ErrorState, LoadingState } from '@/components/states';
import { MaxContentWidth } from '@/constants/theme';
import { formatLagosDate, formatNaira } from '@/lib/format';
import { useSlowLoading } from '@/hooks/use-slow-loading';
import { useColors } from '@/theme';

const PROVIDERS: { id: FundingProvider; name: string }[] = [
  { id: 'flutterwave', name: 'Flutterwave' },
  { id: 'paymentpoint', name: 'PaymentPoint' },
];

export default function FundScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const [failedProvider, setFailedProvider] = useState<FundingProvider | null>(null);

  const funding = useQuery({
    queryKey: ['funding'],
    queryFn: getFunding,
  });
  const slow = useSlowLoading(funding.isLoading);
  const balance = useQuery({
    queryKey: ['balance'],
    queryFn: getBalance,
  });
  const accountMutation = useMutation({
    mutationFn: createPermanentAccount,
    onSuccess: async () => {
      setFailedProvider(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['funding'] }),
        queryClient.invalidateQueries({ queryKey: ['balance'] }),
        queryClient.invalidateQueries({ queryKey: ['me'] }),
      ]);
    },
  });

  function retryAccount(provider: FundingProvider) {
    setFailedProvider(provider);
    accountMutation.mutate(provider);
  }

  let fundingContent;
  if (funding.isLoading) {
    fundingContent = <LoadingState slow={slow} />;
  } else if (funding.isError || !funding.data) {
    fundingContent = <ErrorState error={funding.error} onRetry={() => void funding.refetch()} />;
  } else {
    const { data } = funding;
    const availableProviders = new Set(data.availableProviders);
    const creatingProviders = PROVIDERS.filter((provider) => {
      const status =
        provider.id === 'flutterwave' ? data.permanentStatus : data.paymentPointStatus;
      return status === 'creating';
    });

    fundingContent = (
      <>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.cardTitle, { color: colors.text }]}>
            Bank-transfer accounts
          </Text>
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            Transfer to any account below. Your wallet is credited after the payment provider confirms the deposit.
          </Text>
          {data.accounts.map((account) => {
            const providerName = PROVIDERS.find((provider) => provider.id === account.provider)?.name;
            return (
              <AccountCard
                key={`${account.bankName.toLowerCase()}-${account.accountNumber}`}
                title={providerName ? `${providerName} account` : 'Bank-transfer account'}
                account={account}>
                <Text style={[styles.note, { color: colors.textSecondary }]}>
                  Wallet credit is updated after the transfer is confirmed.
                </Text>
              </AccountCard>
            );
          })}
          {creatingProviders.map((provider) => (
            <Text
              key={provider.id}
              accessibilityLiveRegion="polite"
              style={[styles.note, { color: colors.textSecondary }]}>
              {provider.name} account setup is still in progress. Contact support before trying again.
            </Text>
          ))}
          {PROVIDERS.filter(
            (provider) =>
              availableProviders.has(provider.id) &&
              (provider.id === 'flutterwave'
                ? !data.permanent && !data.permanentStatus
                : !data.paymentPoint && !data.paymentPointStatus),
          ).map((provider) => (
            <View key={provider.id} style={styles.providerAction}>
              {accountMutation.isError && failedProvider === provider.id ? (
                <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
                  {errorMessage(accountMutation.error)}
                </Text>
              ) : null}
              <Button
                label={`Set up ${provider.name} account`}
                onPress={() => retryAccount(provider.id)}
                disabled={accountMutation.isPending}
                loading={accountMutation.isPending && failedProvider === provider.id}
              />
            </View>
          ))}
          {data.accounts.length === 0 &&
          creatingProviders.length === 0 &&
          data.availableProviders.length === 0 ? (
            <Text style={[styles.note, { color: colors.textSecondary }]}>
              Bank-transfer funding is not available right now. Please contact support.
            </Text>
          ) : null}
        </View>

        {data.pending.length > 0 ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text accessibilityRole="header" style={[styles.cardTitle, { color: colors.text }]}>
              Pending transfers
            </Text>
            {data.pending.map((item) => (
              <View key={item.reference} style={styles.pendingRow}>
                <View style={styles.pendingText}>
                  <Text style={[styles.value, { color: colors.text }]}>
                    {formatNaira(item.amountKobo / 100)}
                  </Text>
                  {item.bankName && item.accountNumber ? (
                    <Text style={[styles.note, { color: colors.textSecondary }]}>
                      {item.bankName} · {item.accountNumber}
                    </Text>
                  ) : (
                    <Text style={[styles.note, { color: colors.textSecondary }]}>Preparing transfer</Text>
                  )}
                  {item.status === 'review' ? (
                    <Text style={[styles.note, { color: colors.textSecondary }]}>
                      Payment received · review pending
                    </Text>
                  ) : null}
                </View>
                {item.expiresAt ? (
                  <Text style={[styles.note, { color: colors.textSecondary }]}>
                    Expires {formatLagosDate(item.expiresAt)}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </>
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={styles.balanceRow}>
            <View style={styles.balanceCopy}>
              <Text style={[styles.note, { color: colors.textSecondary }]}>Wallet balance</Text>
              <Text style={[styles.balance, { color: colors.text }]}>
                {balance.isLoading
                  ? 'Loading…'
                  : balance.data
                    ? formatNaira(balance.data.balance)
                    : 'Unavailable'}
              </Text>
              {balance.isError ? (
                <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
                  {errorMessage(balance.error)}
                </Text>
              ) : null}
            </View>
            <Button
              label="Refresh"
              variant="secondary"
              onPress={() => void balance.refetch()}
              disabled={balance.isFetching}
              loading={balance.isFetching}
              accessibilityLabel="Refresh wallet balance"
            />
          </View>
          {fundingContent}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { alignItems: 'center', padding: 16 },
  content: { width: '100%', maxWidth: MaxContentWidth, gap: 16 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  balanceCopy: { flex: 1, gap: 4 },
  balance: { fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  note: { fontSize: 13, lineHeight: 18 },
  error: { fontSize: 14, fontWeight: '600' },
  providerAction: { gap: 8 },
  pendingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  pendingText: { flex: 1, gap: 2 },
  value: { fontSize: 15, fontWeight: '600' },
});
