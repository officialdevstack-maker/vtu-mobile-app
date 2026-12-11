import { useQuery } from '@tanstack/react-query';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getBalance, getFunding } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { FundingProvider } from '@/api/types';
import { AccountCard } from '@/components/account-card';
import { Button } from '@/components/button';
import { ErrorState, LoadingState } from '@/components/states';
import { MaxContentWidth } from '@/constants/theme';
import { formatNaira } from '@/lib/format';
import { useSlowLoading } from '@/hooks/use-slow-loading';
import { useColors } from '@/theme';

const PROVIDERS: { id: FundingProvider; name: string }[] = [
  { id: 'flutterwave', name: 'Flutterwave' },
  { id: 'paymentpoint', name: 'PaymentPoint' },
];

export default function FundScreen() {
  const colors = useColors();

  const funding = useQuery({
    queryKey: ['funding'],
    queryFn: getFunding,
  });
  const slow = useSlowLoading(funding.isLoading);
  const balance = useQuery({
    queryKey: ['balance'],
    queryFn: getBalance,
  });

  let fundingContent;
  if (funding.isLoading) {
    fundingContent = <LoadingState slow={slow} />;
  } else if (funding.isError || !funding.data) {
    fundingContent = <ErrorState error={funding.error} onRetry={() => void funding.refetch()} />;
  } else {
    const { data } = funding;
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
              {provider.name} account setup is incomplete. Sign in again for one safe retry; contact support if it remains unavailable.
            </Text>
          ))}
          {data.accounts.length === 0 &&
          creatingProviders.length === 0 ? (
            <Text style={[styles.note, { color: colors.textSecondary }]}>
              {data.availableProviders.length > 0
                ? 'Account setup runs automatically after sign-in. If it does not appear, contact support.'
                : 'Bank-transfer funding is not available right now. Please contact support.'}
            </Text>
          ) : null}
        </View>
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
});
