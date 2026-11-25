import React, { useEffect, useRef } from 'react';
import {
  Animated,
  BackHandler,
  Modal,
  Platform,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from './AppText';
import { MIN_TOUCH_TARGET } from '../constants/accessibility';
import { colors, radii, shadows, spacing, typography } from '../constants/theme';
import { useI18n } from '../i18n/useI18n';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

export type WebSubscriptionNoticeModalProps = {
  visible: boolean;
  onClose: () => void;
};

export function WebSubscriptionNoticeModal({
  visible,
  onClose,
}: WebSubscriptionNoticeModalProps) {
  const { t } = useI18n();
  const { scale, verticalScale, radius, font, touch } = useResponsiveLayout();

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(24)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (visible) {
      fade.setValue(0);
      slide.setValue(24);
      scaleAnim.setValue(0.95);
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 90, useNativeDriver: true }),
        Animated.timing(slide, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, fade, slide, scaleAnim]);

  useEffect(() => {
    if (!visible) return;
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => backSub.remove();
  }, [visible, onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.overlay, { opacity: fade }]}>
          <TouchableWithoutFeedback>
            <Animated.View
              style={[
                styles.card,
                {
                  transform: [{ scale: scaleAnim }, { translateY: slide }],
                  borderRadius: radius(radii.xl),
                  padding: scale(spacing.xl),
                },
              ]}
            >
              {/* Header Icon & Close */}
              <View style={styles.cardHeader}>
                <View style={[styles.iconWrap, { width: touch(48), height: touch(48), borderRadius: radius(radii.pill) }]}>
                  <Ionicons name="shield-checkmark-outline" size={scale(24)} color={colors.brand} />
                </View>
                <TouchableOpacity
                  style={[styles.closeButton, { width: touch(MIN_TOUCH_TARGET), height: touch(MIN_TOUCH_TARGET) }]}
                  onPress={onClose}
                  activeOpacity={0.7}
                  accessibilityLabel="Close"
                  accessibilityRole="button"
                >
                  <Ionicons name="close" size={scale(22)} color={colors.inkSoft} />
                </TouchableOpacity>
              </View>

              {/* Eyebrow & Title */}
              <View style={styles.badgeRow}>
                <View style={[styles.badge, { borderRadius: radius(radii.pill) }]}>
                  <Ionicons name="shield-checkmark" size={scale(12)} color={colors.brand} />
                  <AppText style={[styles.badgeText, { fontSize: font(11) }]}>
                    {t('subscription.officialBadge')}
                  </AppText>
                </View>
              </View>

              <AppText style={[styles.title, { fontSize: font(18), lineHeight: font(24) }]}>
                {t('subscription.websiteNoticeTitle')}
              </AppText>

              <AppText style={[styles.message, { fontSize: font(13), lineHeight: font(20) }]} lines={null}>
                {t('subscription.websiteNoticeMessage')}
              </AppText>

              {/* Acknowledge Button */}
              <TouchableOpacity
                style={[styles.primaryButton, { minHeight: touch(MIN_TOUCH_TARGET), borderRadius: radius(radii.pill) }]}
                onPress={onClose}
                activeOpacity={0.88}
                accessibilityRole="button"
              >
                <AppText style={[styles.primaryButtonText, { fontSize: font(15) }]}>
                  {t('gate.examReady.confirm')}
                </AppText>
              </TouchableOpacity>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadows.floating,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandSoft,
  },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brandSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    gap: 4,
  },
  badgeText: {
    fontFamily: 'Poppins-Bold',
    color: colors.brand,
  },
  title: {
    marginTop: spacing.xs,
    fontFamily: 'Poppins-Bold',
    color: colors.textPrimary,
  },
  message: {
    marginTop: spacing.xs,
    fontFamily: 'Poppins-Regular',
    color: colors.textSecondary,
  },
  primaryButton: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
    ...shadows.subtle,
  },
  btnIcon: {
    marginRight: 8,
  },
  primaryButtonText: {
    fontFamily: 'Poppins-Bold',
    color: colors.white,
  },
  dismissButton: {
    marginTop: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissText: {
    fontFamily: 'Poppins-Medium',
    color: colors.textSecondary,
  },
});
