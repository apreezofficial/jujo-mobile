import { useState } from 'react';
import { notify } from '../../components/Toast';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { formatAmountInput, stripAmount } from '../../lib/amount';
import { FormField } from '../../components/FormField';
import { pickSetupImage } from './media';
import {
  parsePrice,
  productCategories,
  type LocalMedia,
  type ProductDraft,
} from './model';
import {
  MediaThumbnail,
  SelectField,
  Sheet,
  UploadTile,
  setupStyles as u,
} from './ui';

export function ProductSheet({
  product,
  onSave,
  onClose,
}: {
  product?: ProductDraft;
  onSave: (product: ProductDraft) => void;
  onClose: () => void;
}) {
  const [photo, setPhoto] = useState<LocalMedia | undefined>(product?.photo);
  const [name, setName] = useState(product?.name ?? '');
  const [category, setCategory] = useState(product?.category ?? '');
  const [price, setPrice] = useState(
    product ? String(product.priceMinor / 100) : '',
  );
  const [stock, setStock] = useState(product ? String(product.stock) : '');
  const [picking, setPicking] = useState(false);
  const amount = parsePrice(price);
  const validStock = /^\d+$/.test(stock) && Number.isSafeInteger(Number(stock));
  const ready = !!(
    photo &&
    name.trim() &&
    category &&
    amount !== null &&
    validStock
  );
  async function choosePhoto() {
    setPicking(true);
    try {
      const next = await pickSetupImage();
      if (next) {
        setPhoto(next);
      }
    } catch (error) {
      notify(
        'Choose a product photo',
        error instanceof Error
          ? error.message
          : 'This image could not be opened.',
      );
    } finally {
      setPicking(false);
    }
  }
  return (
    <Sheet
      title={product ? 'Edit product' : 'Add product'}
      visible
      onClose={onClose}
    >
      {!photo ? (
        <>
          <Text style={u.body}>Start with a clear photo of your product.</Text>
          <UploadTile onPress={choosePhoto} disabled={picking} />
        </>
      ) : (
        <>
          <View style={u.row}>
            <MediaThumbnail media={photo} />
            <View style={u.flex}>
              <Text numberOfLines={2} style={u.text}>
                {photo.name}
              </Text>
              <Text style={u.hint}>{fileSize(photo.size)} · File ready</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Replace product photo"
              disabled={picking}
              onPress={choosePhoto}
            >
              <Text style={u.link}>Replace photo</Text>
            </Pressable>
          </View>
          <FormField
            compact
            label="Product name"
            placeholder="Enter product name"
            value={name}
            onChangeText={setName}
            maxLength={120}
            autoCapitalize="words"
          />
          <SelectField
            label="Category"
            value={category}
            options={productCategories}
            onChange={setCategory}
            placeholder="~Select category~"
          />
          <View style={u.twoColumns}>
            <View style={u.flex}>
              <FormField
                compact
                label="Price (NGN)"
                placeholder="₦0"
                value={formatAmountInput(price)}
                onChangeText={v =>
                  setPrice(stripAmount(v).replace(/[^\d.]/g, ''))
                }
                keyboardType="decimal-pad"
                error={
                  price && amount === null
                    ? 'Enter a valid NGN amount.'
                    : undefined
                }
              />
            </View>
            <View style={u.flex}>
              <FormField
                compact
                label="Stock"
                placeholder="0"
                value={stock}
                onChangeText={setStock}
                keyboardType="number-pad"
                error={
                  stock && !validStock ? 'Enter a whole number.' : undefined
                }
              />
            </View>
          </View>
        </>
      )}
      <Button
        label={product ? 'Save changes' : 'Add to catalogue'}
        leadingIcon="plus"
        size="compact"
        disabled={!ready || picking}
        onPress={() => {
          if (!ready || !photo || amount === null) {
            return;
          }
          onSave({
            id: product?.id ?? `product-${Date.now()}`,
            photo,
            name: name.trim(),
            category,
            priceMinor: amount,
            stock: Number(stock),
          });
        }}
        style={s.save}
      />
    </Sheet>
  );
}
export function fileSize(size: number) {
  return size >= 1024 * 1024
    ? `${(size / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;
}
const s = StyleSheet.create({ save: { minHeight: 52 } });
