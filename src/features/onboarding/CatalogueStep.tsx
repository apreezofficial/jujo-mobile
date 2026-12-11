import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';
import { brandVoices, type ProductDraft, type SetupDraft } from './model';
import { ProductSheet } from './ProductSheet';
import {
  EmptyState,
  MediaThumbnail,
  SectionCard,
  SelectField,
  Sheet,
  setupStyles as u,
} from './ui';

export function CatalogueStep({
  draft,
  update,
  onSkip,
}: {
  draft: SetupDraft;
  update: <K extends keyof SetupDraft>(key: K, value: SetupDraft[K]) => void;
  onSkip: () => void;
}) {
  const [editor, setEditor] = useState<ProductDraft | 'new' | null>(null);
  const [colorIndex, setColorIndex] = useState<number | null>(null);
  const [hex, setHex] = useState('');
  const { width } = useWindowDimensions();
  const hasProducts = draft.products.length > 0;
  return (
    <>
      <SectionCard
        title="Keep your collection growing"
        action={
          hasProducts ? (
            <Button
              label="Skip for now"
              size="compact"
              onPress={onSkip}
              style={u.smallButton}
            />
          ) : undefined
        }
      >
        {!hasProducts && (
          <EmptyState
            title="No products yet"
            description="Add your first product to start your catalogue"
          />
        )}
        <Button
          label="Add product"
          leadingIcon="plusCircle"
          size="compact"
          variant="outline"
          onPress={() => setEditor('new')}
        />
        {!hasProducts && (
          <Button
            label="Skip for now"
            size="compact"
            onPress={onSkip}
            style={u.smallButton}
          />
        )}
      </SectionCard>
      <SectionCard title="Brand details">
        <FormField
          compact
          label="Brand tagline"
          placeholder="Bold African prints for everyday style"
          value={draft.tagline}
          onChangeText={value => update('tagline', value)}
          maxLength={160}
          autoCapitalize="sentences"
        />
        <SelectField
          label="Brand voice"
          value={draft.voice}
          options={brandVoices}
          onChange={value => update('voice', value)}
        />
        <View style={localStyles.layout0}>
          <Text style={u.text}>Brand colours</Text>
          <View style={s.colors}>
            {draft.brandColors.map((color, index) => (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={`Brand colour ${index + 1}: ${color}`}
                onPress={() => {
                  setColorIndex(index);
                  setHex(color);
                }}
                style={s.colorChip}
              >
                <View style={[s.swatch, { backgroundColor: color }]} />
                <Text style={s.colorText}>{color}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </SectionCard>
      {hasProducts && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.products}
          decelerationRate="fast"
          snapToInterval={Math.min(width - 66, 440) + 14}
        >
          {draft.products.map(product => (
            <View
              key={product.id}
              style={[s.product, { width: Math.min(width - 66, 440) }]}
            >
              <View style={[u.row, localStyles.spread]}>
                <Text style={[u.heading, u.flex]}>{product.name}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${product.name}`}
                  onPress={() => setEditor(product)}
                  style={u.row}
                >
                  <Text style={u.link}>EDIT</Text>
                  <Image
                    source={require('../../assets/figma/edit.png')}
                    style={s.editIcon}
                    resizeMode="contain"
                  />
                </Pressable>
              </View>
              <MediaThumbnail media={product.photo} large />
              <View style={[u.row, localStyles.spread]}>
                <Text style={[u.text, u.flex]} numberOfLines={1}>
                  {product.photo.name}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Replace photo for ${product.name}`}
                  onPress={() => setEditor(product)}
                >
                  <Text style={u.link}>Replace photo</Text>
                </Pressable>
              </View>
              <ReadOnly label="Product name" value={product.name} />
              <ReadOnly label="Category" value={product.category} dropdown />
              <View style={u.twoColumns}>
                <View style={u.flex}>
                  <ReadOnly
                    label="Price (NGN)"
                    value={`₦${(product.priceMinor / 100).toLocaleString(
                      'en-NG',
                    )}`}
                  />
                </View>
                <View style={u.flex}>
                  <ReadOnly label="Stock" value={String(product.stock)} />
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
      {editor && (
        <ProductSheet
          key={editor === 'new' ? 'new' : editor.id}
          product={editor === 'new' ? undefined : editor}
          onClose={() => setEditor(null)}
          onSave={product => {
            update(
              'products',
              draft.products.some(item => item.id === product.id)
                ? draft.products.map(item =>
                    item.id === product.id ? product : item,
                  )
                : [...draft.products, product],
            );
            setEditor(null);
          }}
        />
      )}
      <Sheet
        title="Brand colour"
        visible={colorIndex !== null}
        onClose={() => setColorIndex(null)}
      >
        <FormField
          compact
          label="Hex colour"
          placeholder="#147A38"
          value={hex}
          onChangeText={setHex}
          maxLength={7}
          autoCapitalize="characters"
          error={
            hex && !/^#[0-9a-f]{6}$/i.test(hex)
              ? 'Use a six-digit hex colour, such as #147A38.'
              : undefined
          }
        />
        <Button
          label="Save colour"
          size="compact"
          disabled={!/^#[0-9a-f]{6}$/i.test(hex)}
          onPress={() => {
            if (colorIndex === null) {
              return;
            }
            update(
              'brandColors',
              draft.brandColors.map((color, index) =>
                index === colorIndex ? hex.toUpperCase() : color,
              ),
            );
            setColorIndex(null);
          }}
        />
      </Sheet>
    </>
  );
}
function ReadOnly({
  label,
  value,
  dropdown = false,
}: {
  label: string;
  value: string;
  dropdown?: boolean;
}) {
  return (
    <View style={localStyles.layout1}>
      <Text style={u.text}>{label}</Text>
      <View style={s.readonly}>
        <Text style={[u.text, localStyles.readonlyText]}>{value}</Text>
        {dropdown && <Icon name="down" size={20} />}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  colors: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
  },
  swatch: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  colorText: { fontSize: 11, color: colors.ink },
  products: { gap: 14 },
  editIcon: { width: 18, height: 18 },
  product: {
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    gap: 16,
    backgroundColor: colors.canvas,
  },
  readonly: {
    minHeight: 48,
    backgroundColor: colors.border,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
});

const localStyles = StyleSheet.create({
  readonlyText: { color: colors.muted, flex: 1 },
  spread: { justifyContent: 'space-between' },
  layout0: { gap: 8 },
  layout1: { gap: 8 },
});
