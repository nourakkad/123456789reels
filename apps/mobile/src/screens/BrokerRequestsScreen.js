import React, { useCallback, useState } from 'react';

import { View, Text, TouchableOpacity, Alert } from 'react-native';

import { useFocusEffect } from '@react-navigation/native';

import { api } from '../lib/api';

import { useI18n } from '../context/I18nContext';

import ScreenScroll from '../components/ScreenScroll';

import DashboardHero from '../components/DashboardHero';

import { useTheme } from '../context/ThemeContext';



export default function BrokerRequestsScreen() {

  const { t } = useI18n();

  const { ds } = useTheme();

  const [open, setOpen] = useState([]);

  const [mine, setMine] = useState([]);

  const [refreshing, setRefreshing] = useState(false);

  const [busyId, setBusyId] = useState(null);



  const load = useCallback(async (isRefresh = false) => {

    if (isRefresh) setRefreshing(true);

    try {

      const [o, m] = await Promise.all([api.getOpenRequests(), api.getMyRequests()]);

      setOpen(o);

      setMine(m);

    } finally {

      setRefreshing(false);

    }

  }, []);



  useFocusEffect(

    useCallback(() => {

      load();

    }, [load]),

  );



  return (

    <ScreenScroll refreshing={refreshing} onRefresh={() => load(true)}>

      <DashboardHero

        kicker={t('brokerDashboard')}

        title={t('requests')}

        subtitle={t('requestsSubtitle')}

      >

        <View style={ds.statsRow}>

          <View style={ds.statCard}>

            <Text style={ds.statValue}>{open.length}</Text>

            <Text style={ds.statLabel}>{t('openRequests')}</Text>

          </View>

          <View style={ds.statCard}>

            <Text style={ds.statValue}>{mine.length}</Text>

            <Text style={ds.statLabel}>{t('myRequests')}</Text>

          </View>

        </View>

      </DashboardHero>



      <Text style={ds.sectionTitleLg}>{t('openRequests')}</Text>

      {!open.length && (

        <View style={ds.emptyCard}>

          <Text style={ds.emptyTitle}>{t('openRequests')}</Text>

          <Text style={ds.emptyText}>{t('noOpenRequests')}</Text>

        </View>

      )}

      {open.map((r) => (

        <View key={r._id} style={ds.card}>

          <Text style={ds.cardTitleSm}>{r.productHint}</Text>

          <Text style={ds.muted}>{r.guestName || t('guestName')} - {r.guestPhone}</Text>

          {!!r.note && <Text style={ds.note}>{r.note}</Text>}

          <TouchableOpacity

            style={[ds.btn, busyId === r._id && ds.btnDisabled]}

            disabled={busyId === r._id}

            onPress={async () => {

              setBusyId(r._id);

              try {

                await api.assignRequest(r._id);

                await load();

              } catch (error) {

                Alert.alert('Error', error.message);

              } finally {

                setBusyId(null);

              }

            }}

          >

            <Text style={ds.btnText}>{t('assign')}</Text>

          </TouchableOpacity>

        </View>

      ))}



      <Text style={ds.sectionTitleLg}>{t('myRequests')}</Text>

      {!mine.length && (

        <View style={ds.emptyCard}>

          <Text style={ds.emptyTitle}>{t('myRequests')}</Text>

          <Text style={ds.emptyText}>{t('noAssignedRequests')}</Text>

        </View>

      )}

      {mine.map((r) => (

        <View key={r._id} style={ds.card}>

          <View style={ds.cardHeader}>

            <Text style={ds.cardTitleSm}>{r.productHint}</Text>

            <Text style={[ds.statusBadge, r.status === 'closed' && ds.statusClosed]}>{r.status}</Text>

          </View>

          {!!r.guestPhone && <Text style={ds.muted}>{r.guestPhone}</Text>}

          {!!r.note && <Text style={ds.note}>{r.note}</Text>}

          {r.status !== 'closed' && (

            <TouchableOpacity

              style={[ds.btnSecondary, busyId === r._id && ds.btnDisabled]}

              disabled={busyId === r._id}

              onPress={async () => {

                setBusyId(r._id);

                try {

                  await api.closeRequest(r._id);

                  await load();

                } catch (error) {

                  Alert.alert('Error', error.message);

                } finally {

                  setBusyId(null);

                }

              }}

            >

              <Text style={ds.btnTextSecondary}>{t('close')}</Text>

            </TouchableOpacity>

          )}

        </View>

      ))}

    </ScreenScroll>

  );

}

