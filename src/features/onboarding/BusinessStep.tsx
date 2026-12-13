import { StyleSheet } from 'react-native';
import { notify } from '../../components/Toast';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';
import { pickSetupImage } from './media';
import { businessCategories, type SetupDraft } from './model';
import { fileSize } from './ProductSheet';
import {
  MediaThumbnail,
  SectionCard,
  SelectField,
  UploadTile,
  setupStyles as u,
} from './ui';

export function BusinessStep({
  draft,
  update,
  errors,
}: {
  draft: SetupDraft;
  update: <K extends keyof SetupDraft>(key: K, value: SetupDraft[K]) => void;
  errors: Record<string, string>;
}) {
  const [picking, setPicking] = useState(false);
  async function chooseLogo() {
    setPicking(true);
    try {
      const logo = await pickSetupImage();
      if (logo) {
        update('logo', logo);
      }
    } catch (error) {
      notify(
        'Choose a business logo',
        error instanceof Error
          ? error.message
          : 'This image could not be opened.',
      );
    } finally {
      setPicking(false);
    }
  }
  return (
    <>
      <SectionCard title="Your business identity">
        <FormField
          compact
          label="Business name"
          placeholder="Enter business name"
          value={draft.businessName}
          onChangeText={value => update('businessName', value)}
          error={errors.businessName}
          maxLength={120}
          autoCapitalize="words"
        />
        <SelectField
          label="Business category"
          placeholder="~Select category~"
          value={draft.category}
          options={businessCategories}
          onChange={value => update('category', value)}
          error={errors.category}
        />
      </SectionCard>
      <SectionCard title="Business logo">
        {draft.logo ? (
          <>
            <View style={u.row}>
              <MediaThumbnail
                media={draft.logo}
                initials={draft.businessName
                  .split(/\s+/)
                  .slice(0, 2)
                  .map(word => word[0])
                  .join('')
                  .toUpperCase()}
              />
              <View style={u.flex}>
                <View style={u.row}>
                  <Text style={u.text}>{draft.logo.name}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove business logo"
                    onPress={() => update('logo', undefined)}
                    hitSlop={8}
                  >
                    <Icon name="trash" size={18} />
                  </Pressable>
                </View>
                <Text style={u.hint}>
                  {fileSize(draft.logo.size)} · File ready
                </Text>
              </View>
            </View>
            <View style={localStyles.layout0}>
              <Button
                label="Replace logo"
                leadingIcon="upload"
                size="compact"
                variant="outline"
                onPress={chooseLogo}
                disabled={picking}
              />
            </View>
            <Text style={u.hint}>
              PNG, JPG or SVG · Up to 5 MB. A square image, at least 400 × 400
              px, works best.
            </Text>
          </>
        ) : (
          <UploadTile onPress={chooseLogo} disabled={picking} />
        )}
      </SectionCard>
      {!!errors.businessName && (
        <Text style={localStyles.layout1}>
          Complete your business identity to continue.
        </Text>
      )}
    </>
  );
}

const localStyles = StyleSheet.create({
  layout0: { alignSelf: 'flex-start' },
  layout1: { color: colors.error, fontSize: 12 },
});
