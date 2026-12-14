/**
 * sic. Pro. There's no billing yet: an account is Pro when it has a row in pro_accounts, which only
 * the server can add (see the pro_accounts migration, not live yet). Asked for on its own, so a
 * failure (or a database that doesn't have the table yet) only means "not Pro", never a broken app.
 * Nothing uses it yet: see useShowInsights.
 */
import { useQuery } from '@tanstack/react-query';
import { Platform } from 'react-native';

import { useMyId } from '@/lib/auth';
import { TALLY_KEY } from '@/lib/data';
import { supabase } from '@/lib/supabase';

/** True or false once known; null while it's still being asked. */
export function useIsPro(): boolean | null {
  const myId = useMyId();
  const query = useQuery({
    queryKey: [...TALLY_KEY, myId, 'pro'],
    queryFn: async () => {
      const { data, error } = await supabase.from('pro_accounts').select('user_id').eq('user_id', myId).maybeSingle();
      if (error) return false;
      return !!data;
    },
    enabled: !!myId,
    staleTime: 5 * 60_000,
  });
  return query.data ?? (query.isPending && !!myId ? null : false);
}

/**
 * Insights (spending analytics): on the web only for now, and shown to everyone while sic. is in
 * preview (the page says it's a Pro feature, free for now). When billing exists, gate it on Pro:
 * return Platform.OS === 'web' && useIsPro(), once the pro_accounts migration is live.
 */
export function useShowInsights(): boolean {
  return Platform.OS === 'web';
}
