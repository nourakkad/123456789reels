import React, { useMemo, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Modal, FlatList, Pressable,
} from 'react-native';
import { PHONE_COUNTRIES, getPhoneCountry } from '@product-reels/shared';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../context/I18nContext';

export default function PhoneNumberField({
  label,
  required = false,
  value,
  onChange,
  error = false,
  hint,
}) {
  const { colors, ds } = useTheme();
  const { t, locale } = useI18n();
  const [pickerOpen, setPickerOpen] = useState(false);
  const country = getPhoneCountry(value?.dialCode);
  const placeholder = country
    ? t('phoneLocalPlaceholder').replace('{digits}', String(country.digits))
    : t('phone');

  const countryOptions = useMemo(
    () => PHONE_COUNTRIES.map((item) => ({
      ...item,
      title: locale === 'ar' ? item.labelAr : item.label,
    })),
    [locale],
  );

  function selectCountry(code) {
    onChange({ dialCode: code, local: value?.local || '' });
    setPickerOpen(false);
  }

  function updateLocal(text) {
    const digits = String(text).replace(/\D/g, '');
    onChange({ dialCode: value?.dialCode || '+971', local: digits });
  }

  return (
    <View style={{ marginBottom: 10 }}>
      {label ? (
        <Text style={ds.label}>
          {label}
          {required ? <Text style={ds.requiredMark}> *</Text> : null}
        </Text>
      ) : null}

      <View style={ds.phoneFieldRow}>
        <TouchableOpacity
          style={[ds.phoneCodeBtn, error && ds.inputError]}
          onPress={() => setPickerOpen(true)}
          activeOpacity={0.85}
        >
          <Text style={ds.phoneCodeText}>{value?.dialCode || '+971'}</Text>
          <Text style={ds.phoneCodeCaret}>▾</Text>
        </TouchableOpacity>

        <TextInput
          style={[ds.phoneLocalInput, error && ds.inputError]}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          value={value?.local || ''}
          onChangeText={updateLocal}
          keyboardType="phone-pad"
          maxLength={country?.digits || 15}
        />
      </View>

      {hint ? <Text style={ds.phoneHint}>{hint}</Text> : null}

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={ds.phonePickerBackdrop} onPress={() => setPickerOpen(false)}>
          <Pressable style={ds.phonePickerCard} onPress={(e) => e.stopPropagation()}>
            <Text style={ds.phonePickerTitle}>{t('countryCode')}</Text>
            <FlatList
              data={countryOptions}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    ds.phonePickerItem,
                    value?.dialCode === item.code && ds.phonePickerItemActive,
                  ]}
                  onPress={() => selectCountry(item.code)}
                >
                  <Text style={ds.phonePickerCode}>{item.code}</Text>
                  <Text style={ds.phonePickerLabel}>{item.title}</Text>
                  <Text style={ds.phonePickerMeta}>
                    {item.digits}
                    {' '}
                    {t('digits')}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
