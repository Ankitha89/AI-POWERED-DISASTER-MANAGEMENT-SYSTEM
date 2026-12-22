import { useEffect, useState } from 'react';

import type {
  LiveDisasterData,
} from '../services/dataMapper';

import type {
  VerifiedVillage,
  BlockedVillage,
} from '../types/villageVerification';

import {
  getSharedVillageVerification,
} from '../services/villageVerificationService';


type LiveVillage =
  LiveDisasterData['villages'][number];


export interface VillageVerificationEntry {

  status:
    | 'verified'
    | 'blocked'
    | 'unavailable';

  verified: VerifiedVillage | null;

  blocked: BlockedVillage | null;

  message: string | null;

}


interface VerificationState {

  source: LiveDisasterData | null;

  entries: Map<string, VillageVerificationEntry>;

  loading: boolean;

  errors: string[];

}


function unavailable(
  message: string
): VillageVerificationEntry {

  return {
    status: 'unavailable',
    verified: null,
    blocked: null,
    message,
  };

}


export function useVillageVerification(
  data: LiveDisasterData | null,
  dashboardLoading: boolean
) {

  const [state, setState] =
    useState<VerificationState>({
      source: null,
      entries: new Map(),
      loading: false,
      errors: [],
    });


  useEffect(() => {

    let cancelled = false;

    if (!data || dashboardLoading) {

      setState({
        source: null,
        entries: new Map(),
        loading: false,
        errors: [],
      });

      return;

    }


    const source = data;


    async function loadVerification() {

      setState({
        source,
        entries: new Map(),
        loading: true,
        errors: [],
      });


      const entries =
        new Map<string, VillageVerificationEntry>();

      const errors: string[] = [];


      const groups =
        new Map<string, LiveVillage[]>();


      // Group villages by disaster

      for (const village of source.villages) {

        if (!village.disasterId) {

          entries.set(
            village.id,
            unavailable('No associated disaster.')
          );

          continue;

        }

        const existing =
          groups.get(village.disasterId) ?? [];

        existing.push(village);

        groups.set(
          village.disasterId,
          existing
        );

      }


      // Retrieve verification for each disaster

      for (const [disasterId, villages] of groups) {

        if (cancelled) return;

        try {

          const result =
            await getSharedVillageVerification(disasterId, source);

          if (cancelled) return;


          const verifiedMap = new Map(
            result.verified_villages.map(
              village => [
                village.village_id,
                village,
              ] as const
            )
          );


          const blockedMap = new Map(
            result.blocked_villages.map(
              village => [
                village.village_id,
                village,
              ] as const
            )
          );


          for (const village of villages) {

            const verified =
              verifiedMap.get(village.id);

            const blocked =
              blockedMap.get(village.id);


            if (verified) {

              // Prevent mismatched assessment display

              if (
                village.approvedReportId !==
                  verified.approved_report_id ||
                village.severity !==
                  verified.severity
              ) {

                entries.set(
                  village.id,
                  unavailable(
                    'Assessment records changed. Refresh data.'
                  )
                );

                continue;

              }


              entries.set(village.id, {
                status: 'verified',
                verified,
                blocked: null,
                message: null,
              });

            } else if (blocked) {

              entries.set(village.id, {
                status: 'blocked',
                verified: null,
                blocked,
                message: blocked.reason,
              });

            } else {

              entries.set(
                village.id,
                unavailable(
                  'Village verification record unavailable.'
                )
              );

            }

          }

        } catch (error) {

          if (cancelled) return;

          const message =
            error instanceof Error
              ? error.message
              : 'Unable to retrieve verification.';

          const disaster = source.disasters.find(
            item => item.id === disasterId
          );

          errors.push(
            `${disaster?.title ?? disasterId}: ${message}`
          );

          for (const village of villages) {

            entries.set(
              village.id,
              unavailable(message)
            );

          }

        }

      }


      if (!cancelled) {

        setState({
          source,
          entries,
          loading: false,
          errors,
        });

      }

    }


    void loadVerification();


    return () => {

      cancelled = true;

    };

  }, [data, dashboardLoading]);


  // Never display verification from an older snapshot

  const isCurrent =
    state.source === data &&
    !dashboardLoading;


  const entries = isCurrent
    ? state.entries
    : new Map<string, VillageVerificationEntry>();


  const loading =
    Boolean(data) &&
    (
      dashboardLoading ||
      !isCurrent ||
      state.loading
    );


  return {

    entries,

    loading,

    errors: isCurrent
      ? state.errors
      : [],

  };

}