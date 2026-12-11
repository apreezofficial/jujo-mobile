import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';
import type { GuidanceDraft } from './guidance';
import type { SetupDraft, SetupStep } from './model';
import { Badge } from './RegistrationHelpScreen';
import { MediaThumbnail, SectionCard, setupStyles as u } from './ui';

export function ReviewStep({
  draft,
  owner,
  email,
  phone,
  guidance,
  guidanceSaved,
  onEdit,
  onComplete,
}: {
  draft: SetupDraft;
  owner: string;
  email: string;
  phone: string;
  guidance: GuidanceDraft;
  guidanceSaved: boolean;
  onEdit: (step: SetupStep) => void;
  onComplete: () => void;
}) {
  const firstName = owner.trim().split(/\s+/)[0];
  const initials = draft.businessName
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0])
    .join('')
    .toUpperCase();
  const place = [guidance.lga, guidance.state].filter(Boolean).join(', ');
  const contact = [email, phone].filter(Boolean).join(' · ');
  return (
    <>
      <View style={s.hero}>
        <Text style={s.heroTitle}>
          Looking good{firstName ? `, ${firstName}` : ''}.
        </Text>
        <Text style={s.heroLead}>A workspace that knows your business.</Text>
        <Text style={s.heroBody}>
          Your profile, brand and products are ready. Complete setup to start
          creating and managing your catalog.
        </Text>
        <Button
          label="Complete setup"
          icon="arrow"
          size="compact"
          onPress={onComplete}
          style={s.complete}
        />
      </View>
      <View style={s.control}>
        <Icon name="lock" filled color={colors.primary} size={19} />
        <View style={u.flex}>
          <Text style={s.controlTitle}>You stay in control</Text>
          <Text style={u.body}>
            Nothing is published to Instagram, Facebook or your business page
            without your approval. Checkout and payments are not live.
          </Text>
        </View>
      </View>
      <SectionCard
        title="Business profile"
        action={
          <Edit label="business profile" onPress={() => onEdit('business')} />
        }
      >
        <View style={u.row}>
          <MediaThumbnail media={draft.logo} initials={initials} />
          <View style={u.flex}>
            <Text style={u.heading}>{draft.businessName}</Text>
            <Text style={u.body}>
              {[draft.category, place].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </View>
        <View style={s.divider} />
        <View>
          <Text style={u.text}>
            {owner ? `${owner} · Business owner` : 'Business owner'}
          </Text>
          {!!contact && <Text style={u.body}>{contact}</Text>}
        </View>
      </SectionCard>
      <SectionCard
        title="Business catalogue"
        action={
          <Edit
            label="business catalogue"
            onPress={() => onEdit('catalogue')}
          />
        }
      >
        {draft.products.length ? (
          draft.products.map(product => (
            <View key={product.id} style={u.row}>
              <MediaThumbnail media={product.photo} />
              <View style={u.flex}>
                <Text style={u.text}>{product.name}</Text>
                <Text style={s.productPrice}>
                  ₦{(product.priceMinor / 100).toLocaleString('en-NG')}
                </Text>
                <Text style={u.body}>
                  {product.category} · {product.stock} in stock
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={u.body}>No products added yet.</Text>
        )}
      </SectionCard>
      <SectionCard
        title="Audience & social accounts"
        action={
          <Edit
            label="audience and social accounts"
            onPress={() => onEdit('audience')}
          />
        }
      >
        <Text style={u.text}>
          {draft.customers.length
            ? draft.customers
                .map(item =>
                  item === 'Others' ? draft.otherCustomers || 'Others' : item,
                )
                .join(' and ')
            : 'No audience selected yet.'}
        </Text>
        {!!draft.goals.length && (
          <Text style={u.text}>{draft.goals.join(' · ')}</Text>
        )}
        <Text style={u.body}>No social accounts connected.</Text>
      </SectionCard>
      <SectionCard
        title="Business registration"
        action={
          <Edit
            label="business registration"
            onPress={() => onEdit('registration')}
          />
        }
      >
        <View style={s.statuses}>
          <Badge>
            {guidanceSaved
              ? 'CAC registration · Guidance draft saved'
              : 'CAC registration · Deferred'}
          </Badge>
          <Badge>Jujo verification · Not submitted</Badge>
        </View>
        <Text style={u.text}>
          {guidanceSaved
            ? 'Your guidance request is saved as a local draft. No CAC application or Jujo verification has been submitted.'
            : 'You chose to continue without registration help for now. No CAC application or Jujo verification has been submitted.'}
        </Text>
        <Text style={u.body}>
          If you submit existing CAC details, Jujo verification will show
          Pending review instead. A guidance request is not a CAC registration.
        </Text>
      </SectionCard>
    </>
  );
}
function Edit({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${label}`}
      onPress={onPress}
      hitSlop={8}
      style={s.edit}
    >
      <Text style={s.editText}>EDIT</Text>
      <Image
        source={require('../../assets/figma/edit.png')}
        style={s.editIcon}
        resizeMode="contain"
      />
    </Pressable>
  );
}
const s = StyleSheet.create({
  hero: {
    backgroundColor: colors.forest,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  heroTitle: { fontSize: 18, fontWeight: '600', color: colors.white },
  heroLead: { fontSize: 15, color: colors.white },
  heroBody: { fontSize: 12, lineHeight: 18, color: '#BCD2C3' },
  complete: { minHeight: 54 },
  control: {
    backgroundColor: '#E3EFE6',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
  },
  controlTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  divider: { height: 1, backgroundColor: colors.border },
  productPrice: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
    marginTop: 4,
  },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingTop: 3 },
  editText: { fontSize: 12, color: colors.primary },
  editIcon: { width: 17, height: 17 },
  statuses: { gap: 8 },
});
