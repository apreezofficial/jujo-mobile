import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import { notify } from '../../components/Toast';
import { SwipeSheet } from '../../components/SwipeSheet';
import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { formatAmountInput, stripAmount } from '../../lib/amount';
import { colors } from '../../theme';
import { pickSetupImage } from '../onboarding/media';
import { toast } from '../../components/Toast';
import {
  catalogueApi,
  categoriesApi,
  collectionsApi,
  type ApiCategory,
  type ApiCollection,
  type Offering,
  type OfferingInput,
} from '../../lib/api/catalogue';
import type { LocalMedia } from '../onboarding/model';
import {
  BottomNavigation,
  WorkspaceHeader,
  type WorkspaceTab,
} from '../home/WorkspaceChrome';

const fromOffering = (o: Offering): InventoryItem => ({
  id: o.id,
  name: o.name,
  description: o.description ?? '',
  category: o.category ?? '',
  collection: '',
  type: o.kind === 'service' ? 'Service' : 'Product',
  price: o.price === null ? '' : String(o.price),
  stock: '',
  status: !o.active ? 'Draft' : o.available ? 'Active' : 'Out of stock',
  sku: o.reference ?? '',
  image: 0,
  updatedAt: Date.parse(o.updated_at) || undefined,
});
const toInput = (i: InventoryItem): OfferingInput => ({
  name: i.name.trim(),
  kind: i.type === 'Service' ? 'service' : 'product',
  description: i.description.trim() || null,
  category: i.category.trim() || null,
  available: i.status !== 'Out of stock',
  active: i.status !== 'Draft',
  reference: i.sku.trim() || null,
  price: Number(i.price.replace(/[^0-9.]/g, '')) || null,
});
type Area = 'Media library' | 'Post catalogue' | 'Products & services';
type ProductType = 'Product' | 'Service';
type InventoryItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  collection: string;
  type: ProductType;
  price: string;
  comparePrice?: string;
  tracked?: boolean;
  updatedAt?: number;
  stock: string;
  status: 'Active' | 'Draft' | 'Out of stock';
  sku: string;
  image: number;
  media?: LocalMedia[];
  address?: string;
  pricingFormat?: string;
  availability?: string;
  options?: string[];
  duration?: string;
  capacity?: string;
};

const productPlaceholder = require('../../assets/figma/shopping-bag-01.png');

export function ProductsScreen({
  name,
  onOpenBusiness,
  onSelectTab,
  onOpenStudio,
  onArea,
  navTab = 'More',
  startAddingProduct = false,
  businessId,
}: {
  businessId?: string | null;
  name: string;
  onOpenBusiness: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenStudio: () => void;
  onArea: (area: Area) => void;
  navTab?: WorkspaceTab;
  startAddingProduct?: boolean;
}) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [serverCategories, setServerCategories] = useState<ApiCategory[]>([]);
  const [serverCollections, setServerCollections] = useState<ApiCollection[]>(
    [],
  );
  const [categoriesList, setCategoriesList] = useState<string[]>([]);
  const [collectionsList, setCollectionsList] = useState<string[]>([]);
  useEffect(() => {
    if (!businessId) return;
    let live = true;
    void Promise.allSettled([
      catalogueApi.list(businessId),
      categoriesApi.list(businessId),
      collectionsApi.list(businessId),
    ]).then(([catRes, groupsRes, colsRes]) => {
      if (!live) return;
      if (catRes.status === 'fulfilled') {
        const mapped = catRes.value.items.map(fromOffering);
        setItems(mapped);
        const derivedCats = Array.from(
          new Set(mapped.map(m => m.category).filter(Boolean)),
        );
        if (groupsRes.status === 'fulfilled') {
          setServerCategories(groupsRes.value.items);
          setCategoriesList(
            Array.from(
              new Set([
                ...groupsRes.value.items.map(c => c.name),
                ...derivedCats,
              ]),
            ),
          );
        } else {
          setCategoriesList(derivedCats);
        }
      } else {
        toast.error(
          'Could not load your catalogue',
          catRes.reason instanceof Error ? catRes.reason.message : undefined,
        );
      }
      if (colsRes.status === 'fulfilled') {
        setServerCollections(colsRes.value.items);
        setCollectionsList(colsRes.value.items.map(c => c.name));
        setCollectionDrafts(old => {
          const next = { ...old };
          for (const col of colsRes.value.items) {
            if (!next[col.name]) {
              next[col.name] = {
                description: col.description ?? '',
                ids: [],
              };
            }
          }
          return next;
        });
      }
    });
    return () => {
      live = false;
    };
  }, [businessId]);
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [segment, setSegment] = useState<
    'Product' | 'Category' | 'Collection' | 'Service'
  >('Product');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState({
    category: 'All',
    collection: 'All',
    type: 'All',
    status: 'All',
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const [formItem, setFormItem] = useState<InventoryItem | null>(() =>
    startAddingProduct ? blankItem('Product') : null,
  );
  const [formType, setFormType] = useState<ProductType>('Product');
  const [edit, setEdit] = useState(false);
  const [detail, setDetail] = useState<InventoryItem | null>(null);
  const [menu, setMenu] = useState<InventoryItem | null>(null);
  const [fieldPicker, setFieldPicker] = useState<
    'category' | 'collection' | 'duration' | 'capacity' | null
  >(null);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [hours, setHours] = useState([
    true,
    true,
    true,
    true,
    true,
    false,
    false,
  ]);
  const [filterDraft, setFilterDraft] = useState(filter);
  const [draft, setDraft] = useState<InventoryItem>(blankItem('Product'));
  const [optionName, setOptionName] = useState('');
  const [tracked, setTracked] = useState(false);
  const [media, setMedia] = useState<LocalMedia[]>([]);
  const [groupEditor, setGroupEditor] = useState<
    'Category' | 'Collection' | null
  >(null);
  const [collectionQuery, setCollectionQuery] = useState('');
  const [collectionDetail, setCollectionDetail] = useState<string | null>(null);
  const [collectionDrafts, setCollectionDrafts] = useState<
    Record<string, { description: string; ids: string[]; cover?: string }>
  >({});
  const [collectionDescription, setCollectionDescription] = useState('');
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [collectionCover, setCollectionCover] = useState<string>();
  const [browsing, setBrowsing] = useState(false);
  function startCollection(name?: string) {
    const saved = name ? collectionDrafts[name] : undefined;
    setGroupEditor('Collection');
    setEditingGroup(name ?? null);
    setGroupName(name ?? '');
    setCollectionDescription(saved?.description ?? '');
    setCollectionIds(
      saved?.ids ??
        items.filter(item => item.collection === name).map(item => item.id),
    );
    setCollectionCover(saved?.cover);
    setBrowsing(false);
  }
  function members(name: string) {
    const saved = collectionDrafts[name];
    return items.filter(item =>
      saved ? saved.ids.includes(item.id) : item.collection === name,
    );
  }
  const [groupName, setGroupName] = useState('');
  const [editingGroup, setEditingGroup] = useState<string | null>(null);

  const [dateRange, setDateRange] = useState('Last 7 days');
  const products = items.filter(item => item.type === 'Product');
  const services = items.filter(item => item.type === 'Service');
  const visibleServices = services.filter(item =>
    [item.name, item.category, item.address, item.sku]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const filtered = useMemo(
    () =>
      items.filter(
        item =>
          item.type === 'Product' &&
          (dateRange === 'All time' ||
            !item.updatedAt ||
            Date.now() - item.updatedAt <=
              (dateRange === 'Last 7 days' ? 7 : 30) * 86400000) &&
          `${item.name} ${item.category} ${item.collection} ${item.sku}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (filter.category === 'All' || item.category === filter.category) &&
          (filter.collection === 'All' ||
            item.collection === filter.collection) &&
          (filter.type === 'All' || item.type === filter.type) &&
          (filter.status === 'All' || item.status === filter.status),
      ),
    [dateRange, filter, items, query],
  );
  const catCounts = categoriesList.map(category => ({
    name: category,
    count: items.filter(item => item.category === category).length,
    date: category === 'Services' ? '6 Nov 2026' : '8 Nov 2026',
    description: `${category} for everyday living.`,
  }));
  const collCounts = collectionsList.map(collection => ({
    name: collection,
    count: items.filter(item => item.collection === collection).length,
    date: '8 Nov 2026',
    description: `Products in ${collection.toLowerCase()}.`,
  }));

  function openNew(type: ProductType = 'Product') {
    setOptionName('');
    setFormType(type);
    setEdit(false);
    setDraft(blankItem(type));
    setMedia([]);
    setTracked(false);
    setFormItem(blankItem(type));
  }
  function openEdit(item: InventoryItem) {
    setOptionName('');
    setDraft({ ...item });
    setFormType(item.type);
    setEdit(true);
    setMedia(item.media ?? []);
    setTracked(item.tracked ?? Number(item.stock) > 0);
    setFormItem(item);
  }
  async function pickMedia() {
    try {
      const file = await pickSetupImage();
      if (file) setMedia(previous => [...previous, file].slice(0, 8));
    } catch (error) {
      notify(
        'Could not add image',
        error instanceof Error ? error.message : 'Choose an image under 5 MB.',
      );
    }
  }
  function save() {
    if (
      !draft.name.trim() ||
      (!draft.price.trim() && draft.pricingFormat !== 'Quote')
    ) {
      notify(
        'Complete required fields',
        `${formType} name and price are required.`,
      );
      return;
    }
    const result = {
      ...draft,
      media,
      tracked,
      updatedAt: Date.now(),
      id: edit ? draft.id : `FRM-${String(items.length + 1).padStart(3, '0')}`,
      sku: edit
        ? draft.sku
        : `FRM-${String(items.length + 1).padStart(3, '0')}`,
      status: draft.status as InventoryItem['status'],
    };
    setFormItem(null);
    if (!businessId) return;
    const saving = edit
      ? catalogueApi.patch(businessId, draft.id, toInput(result))
      : catalogueApi.create(businessId, toInput(result));
    saving
      .then(saved => {
        const next = { ...result, ...fromOffering(saved), media, tracked };
        setItems(old =>
          edit
            ? old.map(item => (item.id === draft.id ? next : item))
            : [next, ...old],
        );
        toast.success(edit ? 'Changes saved' : `${formType} saved`);
      })
      .catch(e =>
        toast.error(
          'Could not save',
          e instanceof Error ? e.message : undefined,
        ),
      );
  }
  function setDraftField(key: keyof InventoryItem, value: string) {
    setDraft(old => ({ ...old, [key]: value }));
  }
  async function saveGroup() {
    const value = groupName.trim();
    if (!value || !groupEditor) return;
    if (groupEditor === 'Collection') {
      if (
        collectionsList.some(
          name =>
            name !== editingGroup && name.toLowerCase() === value.toLowerCase(),
        )
      ) {
        notify('Choose a unique collection name');
        return;
      }
      if (businessId) {
        try {
          const existing = editingGroup
            ? serverCollections.find(c => c.name === editingGroup)
            : undefined;
          const saved = existing
            ? await collectionsApi.patch(businessId, existing.id, {
                name: value,
                description: collectionDescription.trim() || null,
              })
            : await collectionsApi.create(businessId, {
                name: value,
                description: collectionDescription.trim() || null,
                is_active: true,
              });
          if (collectionIds.length > 0) {
            await collectionsApi.addProducts(
              businessId,
              saved.id,
              collectionIds,
            );
          }
          setServerCollections(old =>
            existing
              ? old.map(c => (c.id === saved.id ? saved : c))
              : [saved, ...old],
          );
          toast.success(
            existing ? 'Collection updated' : 'Collection created',
          );
        } catch (err) {
          toast.error(
            'Could not save collection',
            err instanceof Error ? err.message : undefined,
          );
          return;
        }
      }
      setCollectionDrafts(old => ({
        ...old,
        [value]: {
          description: collectionDescription,
          ids: collectionIds,
          cover: collectionCover,
        },
      }));
      if (collectionDetail === editingGroup && editingGroup)
        setCollectionDetail(value);
    } else if (groupEditor === 'Category' && businessId) {
      try {
        const existing = editingGroup
          ? serverCategories.find(c => c.name === editingGroup)
          : undefined;
        const saved = existing
          ? await categoriesApi.patch(businessId, existing.id, value)
          : await categoriesApi.create(businessId, value);
        setServerCategories(old =>
          existing
            ? old.map(c => (c.id === saved.id ? saved : c))
            : [saved, ...old],
        );
        toast.success(existing ? 'Category updated' : 'Category created');
      } catch (err) {
        toast.error(
          'Could not save category',
          err instanceof Error ? err.message : undefined,
        );
        return;
      }
    }
    const setter =
      groupEditor === 'Category' ? setCategoriesList : setCollectionsList;
    setter(old =>
      editingGroup
        ? old.map(oldName => (oldName === editingGroup ? value : oldName))
        : old.includes(value)
        ? old
        : [...old, value],
    );
    setGroupEditor(null);
    setEditingGroup(null);
    setGroupName('');
  }

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
      <StatusBar barStyle="dark-content" />
      {formItem && formItem.type !== 'Service' ? (
        <>
          <DetailHeader
            title={`${edit ? 'Edit' : 'Add'} ${formType.toLowerCase()}`}
            onBack={() => setFormItem(null)}
          />
          <KeyboardFormScroll
            contentContainerStyle={s.formContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={s.pageTitle}>
              {edit ? 'Edit product' : 'Add product'}
            </Text>
            <Text style={s.muted}>
              Bring the details to life. Changes go live when you save.
            </Text>
            <Card>
              <Text style={s.cardTitle}>{formType} information</Text>
              <Text style={s.muted}>
                Tell customers what makes your {formType.toLowerCase()} special.
              </Text>
              <Field
                label={`${formType} name *`}
                value={draft.name}
                placeholder="e.g. Sculpture vase"
                onChangeText={value => setDraftField('name', value)}
              />
              {formType === 'Service' && (
                <Field
                  label="Address"
                  value={draft.address}
                  placeholder="Enter business address"
                  onChangeText={value => setDraftField('address', value)}
                  hint="Leave empty if an online service"
                />
              )}
              <Field
                label="Description"
                value={draft.description}
                placeholder="Enter description"
                onChangeText={value => setDraftField('description', value)}
                multiline
              />
            </Card>
            {formType === 'Product' && (
              <Card>
                <Text style={s.cardTitle}>Media</Text>
                <Text style={s.muted}>
                  {media.length} of 8 images · First image is your cover
                </Text>
                <View style={s.thumbRow}>
                  {media.map((image, i) => (
                    <Image
                      key={`${image.uri}-${i}`}
                      source={{ uri: image.uri }}
                      style={s.thumb}
                    />
                  ))}
                </View>
                <Pressable onPress={pickMedia} style={s.uploadBox}>
                  <Image
                    source={require('../../assets/figma/image.png')}
                    style={s.formUploadIcon}
                    resizeMode="contain"
                  />
                  <Text style={s.uploadText}>
                    <Text style={s.green}>Click to upload</Text> or drag and
                    drop
                  </Text>
                  <Text style={s.muted}>
                    SVG, PNG, JPG or GIF (max 5 MB. 400 x 400 px)
                  </Text>
                </Pressable>
              </Card>
            )}
            <Card>
              <Text style={s.cardTitle}>
                {formType === 'Service' ? 'Pricing' : 'Pricing & inventory'}
              </Text>
              {formType === 'Product' && (
                <Text style={s.muted}>SKU: {draft.sku}</Text>
              )}
              <Field
                label="Price (Naira) *"
                value={draft.price ? `₦${formatAmountInput(draft.price)}` : ''}
                keyboardType="decimal-pad"
                placeholder="₦0.00"
                onChangeText={value =>
                  setDraftField(
                    'price',
                    stripAmount(value).replace(/[^\d.]/g, ''),
                  )
                }
              />
              {formType === 'Product' ? (
                <>
                  <View style={{ gap: 12 }}>
                    <Field
                      label="Compare-at price"
                      value={
                        draft.comparePrice
                          ? formatAmountInput(draft.comparePrice)
                          : ''
                      }
                      keyboardType="decimal-pad"
                      placeholder="₦0.00"
                      onChangeText={value =>
                        setDraftField(
                          'comparePrice',
                          stripAmount(value).replace(/[^\d.]/g, ''),
                        )
                      }
                    />
                    <Field
                      label="Stock available"
                      value={draft.stock}
                      keyboardType="number-pad"
                      placeholder="0"
                      onChangeText={value => setDraftField('stock', value)}
                    />
                  </View>
                  <View
                    style={[s.switchRow, { justifyContent: 'space-between' }]}
                  >
                    <Text style={s.fieldLabel}>Track inventory</Text>
                    <Switch
                      value={tracked}
                      onValueChange={setTracked}
                      trackColor={{ true: colors.workspaceGreen }}
                    />
                  </View>
                </>
              ) : (
                <>
                  <Field
                    label="Address"
                    value={draft.address}
                    placeholder="Business address (optional)"
                    onChangeText={value => setDraftField('address', value)}
                  />
                  <Pressable
                    style={s.pickerField}
                    onPress={() => setFieldPicker('duration')}
                  >
                    <Text style={s.pickerText}>
                      {draft.duration || '~select duration~'}
                    </Text>
                    <Icon name="down" size={19} />
                  </Pressable>
                  <Pressable
                    style={s.pickerField}
                    onPress={() => setFieldPicker('capacity')}
                  >
                    <Text style={s.pickerText}>
                      {draft.capacity || '~select capacity~'}
                    </Text>
                    <Icon name="down" size={19} />
                  </Pressable>
                </>
              )}
            </Card>
            {formType === 'Service' && (
              <Card>
                <Text style={s.cardTitle}>Booking &amp; availability</Text>
                <Text style={s.fieldLabel}>Opening hours</Text>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                  (day, i) => (
                    <View key={day} style={s.hourRow}>
                      <Text style={s.hourDay}>{day}</Text>
                      <Text style={s.hourTime}>
                        {hours[i] ? '09:00 AM  –  05:00 PM' : 'Closed'}
                      </Text>
                    </View>
                  ),
                )}
                <Pressable onPress={() => setHoursOpen(true)}>
                  <Text style={s.green}>Edit hours</Text>
                </Pressable>
              </Card>
            )}
            {edit ? (
              <Card>
                <Text style={s.cardTitle}>Catalogue preview</Text>
                <Image
                  source={media[0] ? { uri: media[0].uri } : draft.image}
                  style={s.previewImage}
                  resizeMode="cover"
                />
                <View style={s.previewTitleRow}>
                  <Text style={s.productTitle}>{draft.name}</Text>
                  <Badge label={draft.status} />
                </View>
                <Text style={s.price}>{money(draft.price)}</Text>
                <Text style={s.muted}>{draft.stock} in stock</Text>
                <Text style={s.muted}>
                  {draft.category} · {draft.type}
                </Text>
                <Text style={s.green}>{draft.collection} +1</Text>
              </Card>
            ) : (
              <Card>
                <Text style={s.cardTitle}>Catalogue preview</Text>
                <View
                  style={[s.tip, { alignItems: 'center', paddingVertical: 24 }]}
                >
                  <Text style={s.productTitle}>No preview available</Text>
                  <Text style={s.muted}>Fill business details to preview</Text>
                </View>
              </Card>
            )}
            <Card>
              <Text style={s.cardTitle}>Publishing</Text>
              <Text style={s.productTitle}>
                {draft.status === 'Active' ? 'Published' : 'Unpublished'}
              </Text>
              <Text style={s.muted}>
                {draft.status === 'Active'
                  ? 'Visible in your online catalogue.'
                  : 'Not visible in your online catalogue.'}
              </Text>
              <Pressable
                onPress={() =>
                  setDraftField(
                    'status',
                    draft.status === 'Active' ? 'Draft' : 'Active',
                  )
                }
                style={s.outlineButton}
              >
                <Text style={s.green}>
                  {draft.status === 'Active'
                    ? 'Unpublish product'
                    : 'Publish product'}
                </Text>
              </Pressable>
            </Card>
            <Card>
              <Text style={s.cardTitle}>Organization</Text>
              <Text style={s.fieldLabel}>Category</Text>
              <Pressable
                style={s.pickerField}
                onPress={() => setFieldPicker('category')}
              >
                <Text style={s.pickerText}>
                  {draft.category || '~select category~'}
                </Text>
                <Icon name="down" size={19} />
              </Pressable>
              <Text style={s.fieldLabel}>Collection</Text>
              <Pressable
                style={s.pickerField}
                onPress={() => setFieldPicker('collection')}
              >
                <Text style={s.pickerText}>
                  {draft.collection || '~select collection~'}
                </Text>
                <Icon name="down" size={19} />
              </Pressable>
              <Text style={s.tagBox}>
                Tags:{' '}
                {draft.category ? `${draft.category}, Handmade, Home` : '–'}
              </Text>
            </Card>
            <Card>
              <Text style={s.cardTitle}>Options</Text>
              <TextInput
                style={s.input}
                value={optionName}
                onChangeText={setOptionName}
                placeholder="e.g. Large"
              />
              <Pressable
                onPress={() => {
                  const option = optionName.trim();
                  if (
                    !option ||
                    draft.options?.some(
                      value => value.toLowerCase() === option.toLowerCase(),
                    )
                  )
                    return;
                  setDraft(old => ({
                    ...old,
                    options: [...(old.options ?? []), option],
                  }));
                  setOptionName('');
                }}
              >
                <Text style={s.green}>Add option</Text>
              </Pressable>
              <View style={s.filterChips}>
                {draft.options?.map(option => (
                  <Pressable
                    key={option}
                    style={s.miniChip}
                    accessibilityLabel={`Remove ${option}`}
                    onPress={() =>
                      setDraft(old => ({
                        ...old,
                        options: old.options?.filter(value => value !== option),
                      }))
                    }
                  >
                    <Text style={s.miniChipText}>{option} ×</Text>
                  </Pressable>
                ))}
              </View>
            </Card>
            {edit && (
              <Card>
                <Text style={s.cardTitle}>Use in studio?</Text>
                <Text style={s.muted}>
                  Use your {formType.toLowerCase()} details as a starting point.
                </Text>
                <Pressable onPress={onOpenStudio} style={s.outlineButton}>
                  <Text style={s.green}>Create Marketing Content</Text>
                </Pressable>
                <Pressable onPress={onOpenStudio} style={s.outlineButton}>
                  <Text style={s.green}>Promote Product</Text>
                </Pressable>
              </Card>
            )}
          </KeyboardFormScroll>
          <View style={s.footer}>
            <Pressable
              onPress={() => setFormItem(null)}
              style={[s.footerButton, s.outlineButton]}
            >
              <Icon
                name="closeCircle"
                size={20}
                color={colors.workspaceGreen}
              />
              <Text style={s.green}>Cancel</Text>
            </Pressable>
            <Pressable onPress={save} style={[s.footerButton, s.primaryButton]}>
              <Text style={s.white}>
                {edit ? 'Save changes' : `Save ${formType.toLowerCase()}`}
              </Text>
            </Pressable>
          </View>
        </>
      ) : (
        <>
          <WorkspaceHeader name={name} onOpenBusiness={onOpenBusiness} />
          <ScrollView
            contentContainerStyle={s.listContent}
            showsVerticalScrollIndicator={false}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.areaTabs}
            >
              {(
                [
                  'Media library',
                  'Post catalogue',
                  'Products & services',
                ] as Area[]
              ).map(label => (
                <Pressable
                  key={label}
                  onPress={() => onArea(label)}
                  style={s.areaTab}
                >
                  <Text
                    style={[
                      s.areaText,
                      label === 'Products & services' && s.areaActive,
                    ]}
                  >
                    {label}
                  </Text>
                  {label === 'Products & services' && (
                    <View style={s.underline} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
            <Text style={s.eyebrow}>
              {segment === 'Collection' ? '' : 'BUSINESS INVENTORY'}
            </Text>
            <Text style={s.pageTitle}>
              {segment === 'Collection'
                ? 'A little order. More discovery.'
                : segment === 'Service'
                ? 'Services'
                : segment === 'Product'
                ? 'Product'
                : 'Products & services'}
            </Text>
            <Text style={s.mutedLarge}>
              {segment === 'Category'
                ? 'Your categories, your way. Classify each product in one business-owned category.'
                : segment === 'Collection'
                ? 'Curate products and services into collections customers will love.'
                : name.toUpperCase()}
            </Text>
            <Pressable
              onPress={() => {
                if (segment === 'Product') openNew();
                else if (segment === 'Service') openNew('Service');
                else if (segment === 'Collection') startCollection();
                else {
                  setGroupEditor(segment);
                  setEditingGroup(null);
                  setGroupName('');
                }
              }}
              style={s.addButton}
            >
              <Image
                source={require('../../assets/icons/create.png')}
                style={s.addButtonIcon}
                resizeMode="contain"
              />
              <Text style={s.white}>
                {segment === 'Product'
                  ? 'Add new product'
                  : segment === 'Collection'
                  ? 'Create Collection'
                  : segment === 'Service'
                  ? 'Add a service'
                  : 'Add category'}
              </Text>
            </Pressable>
            <View style={s.segments}>
              {(['Product', 'Service', 'Category', 'Collection'] as const).map(
                label => (
                  <Pressable
                    key={label}
                    onPress={() => setSegment(label)}
                    style={s.segment}
                  >
                    <Text
                      style={[s.segmentText, segment === label && s.segmentOn]}
                    >
                      {label === 'Product'
                        ? 'Products'
                        : label === 'Service'
                        ? 'Services'
                        : label}
                    </Text>
                    {segment === label && <View style={s.segmentLine} />}
                  </Pressable>
                ),
              )}
            </View>
            {segment === 'Service' ? (
              <>
                <TextInput
                  style={[s.input, s.collectionSearch]}
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search name, category or asset"
                />
                <View style={s.collectionCard}>
                  {visibleServices.map(item => (
                    <Pressable
                      key={item.id}
                      style={[
                        s.collectionActions,
                        {
                          justifyContent: 'space-between',
                          paddingVertical: 12,
                        },
                      ]}
                      onPress={() => openEdit(item)}
                    >
                      <View style={s.rowCopy}>
                        <Text style={s.productTitle}>{item.name}</Text>
                        <Text style={s.muted}>
                          {[item.duration, item.address]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      </View>
                      <View style={s.rowEnd}>
                        <Text style={s.productTitle}>
                          {item.pricingFormat === 'Quote'
                            ? 'After quotation'
                            : `${
                                item.pricingFormat === 'From' ? 'From ' : ''
                              }₦${Number(item.price).toLocaleString()}${
                                item.pricingFormat === 'Per unit'
                                  ? ' per unit'
                                  : ''
                              }`}
                        </Text>
                        <Text style={s.badge}>
                          {item.availability || 'By appointment'}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
                <Text style={s.muted}>
                  Showing {visibleServices.length} of {services.length}{' '}
                  services.
                </Text>
              </>
            ) : segment === 'Product' ? (
              <>
                <View style={s.dateRow}>
                  <Text style={s.muted}>Filter by:</Text>
                  <Pressable
                    style={s.pill}
                    onPress={() =>
                      notify(
                        'Filter by',
                        undefined,
                        ['Last 7 days', 'Last 30 days', 'All time'].map(
                          text => ({ text, onPress: () => setDateRange(text) }),
                        ),
                      )
                    }
                  >
                    <Text style={s.pillText}>{dateRange}</Text>
                    <Icon name="down" size={16} />
                  </Pressable>
                </View>
                <View style={[s.statsGrid, { gap: 8 }]}>
                  {[
                    ['Products', products.length],
                    [
                      'Available',
                      products.filter(item => item.status === 'Active').length,
                    ],
                    [
                      'Out of stock',
                      products.filter(item => item.status === 'Out of stock')
                        .length,
                    ],
                    [
                      'Categories',
                      new Set(
                        products.map(item => item.category).filter(Boolean),
                      ).size,
                    ],
                  ].map(([label, value]) => (
                    <View key={label} style={s.statCard}>
                      <Text style={s.statLabel}>{label}</Text>
                      <Text style={s.statValue}>{value}</Text>
                    </View>
                  ))}
                </View>
                <View style={s.searchRow}>
                  <Icon name="search" size={19} color="#87919F" />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search name, category or asset"
                    placeholderTextColor="#87919F"
                    style={s.searchInput}
                  />
                  <Pressable
                    onPress={() => {
                      setFilterDraft(filter);
                      setFilterOpen(true);
                    }}
                    style={s.filterButton}
                  >
                    <Image
                      source={require('../../assets/figma/filter.png')}
                      style={s.filterGlyph}
                      resizeMode="contain"
                    />
                  </Pressable>
                </View>
                <View style={s.filterChips}>
                  <MiniChip
                    label={`Category: ${filter.category}`}
                    onPress={() => cycle('category')}
                  />
                  <MiniChip
                    label={`Status: ${filter.status}`}
                    onPress={() => cycle('status')}
                  />
                </View>
                <View style={s.resultRow}>
                  <Text style={s.muted}>
                    Showing {filtered.length} of {products.length} products
                  </Text>
                  <View style={s.viewSwitch}>
                    <Pressable
                      onPress={() => setView('list')}
                      style={[s.viewButton, view === 'list' && s.viewActive]}
                    >
                      <Text style={s.viewGlyph}>☷</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setView('grid')}
                      style={[s.viewButton, view === 'grid' && s.viewActive]}
                    >
                      <Text style={s.viewGlyph}>▦</Text>
                    </Pressable>
                  </View>
                </View>
                {filtered.length ? (
                  view === 'list' ? (
                    filtered.map(item => (
                      <InventoryRow
                        key={item.id}
                        item={item}
                        onPress={() => setDetail(item)}
                        onMenu={() => setMenu(item)}
                      />
                    ))
                  ) : (
                    <View style={s.productGrid}>
                      {filtered.map(item => (
                        <InventoryTile
                          key={item.id}
                          item={item}
                          onPress={() => setDetail(item)}
                          onMenu={() => setMenu(item)}
                        />
                      ))}
                    </View>
                  )
                ) : (
                  <View style={s.empty}>
                    <Image
                      source={require('../../assets/motions/jujo-empty-stall.gif')}
                      style={s.emptyImage}
                      resizeMode="contain"
                    />
                    <Text style={s.productTitle}>No preview available</Text>
                    <Text style={s.muted}>
                      Recently loaded products will appear here
                    </Text>
                  </View>
                )}
              </>
            ) : segment === 'Category' ? (
              <>
                <View style={s.tip}>
                  <Text style={s.productTitle}>One product. One category.</Text>
                  <Text style={s.muted}>
                    Custom groups owned by your business. For campaigns spanning
                    categories, use Collections.
                  </Text>
                </View>
                <Text style={s.resultText}>
                  {categoriesList.length} categories · {items.length} products
                  classified
                </Text>
                {catCounts.map(cat => (
                  <GroupCard
                    key={cat.name}
                    group={cat}
                    onPress={() =>
                      setMenu({
                        ...blankItem('Product'),
                        id: cat.name,
                        name: cat.name,
                        stock: String(cat.count),
                      })
                    }
                  />
                ))}
              </>
            ) : (
              <>
                <View style={s.tip}>
                  <Text style={s.productTitle}>Made by you, not by rules.</Text>
                  <Text style={s.muted}>
                    Add products by hand for a purpose or campaign. A product
                    can belong to many collections.
                  </Text>
                </View>
                <Text style={s.productTitle}>
                  {collCounts.length} collections
                </Text>
                <Text style={s.muted}>
                  Products may overlap between collections
                </Text>
                <TextInput
                  value={collectionQuery}
                  onChangeText={setCollectionQuery}
                  placeholder="Search collections"
                  style={[s.input, s.collectionSearch]}
                />
                {collCounts
                  .filter(group =>
                    group.name
                      .toLowerCase()
                      .includes(collectionQuery.toLowerCase()),
                  )
                  .map(group => {
                    const entries = members(group.name);
                    const cover = collectionDrafts[group.name]?.cover;
                    return (
                      <View key={group.name} style={s.collectionCard}>
                        {cover || entries[0]?.image ? (
                          <Image
                            source={cover ? { uri: cover } : entries[0].image}
                            style={s.collectionImage}
                          />
                        ) : null}
                        <Text style={s.productTitle}>{group.name}</Text>
                        <Text style={s.muted}>
                          {entries.length} items ·{' '}
                          {group.name === 'Gifting edit'
                            ? 'Draft'
                            : 'Published'}
                        </Text>
                        <Text style={s.muted}>
                          {collectionDrafts[group.name]?.description ||
                            group.description}
                        </Text>
                        <View style={s.collectionActions}>
                          <Pressable
                            onPress={() => setCollectionDetail(group.name)}
                          >
                            <Text style={s.green}>View</Text>
                          </Pressable>
                          <Pressable
                            onPress={() => startCollection(group.name)}
                          >
                            <Text style={s.green}>Edit</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
              </>
            )}
          </ScrollView>
          <BottomNavigation selected={navTab} onSelect={onSelectTab} />
        </>
      )}
      <Modal
        transparent
        visible={!!formItem && formType === 'Service'}
        animationType="slide"
        onRequestClose={() => setFormItem(null)}
      >
        <View style={s.scrim}>
          <View style={[s.filterSheet, { maxHeight: '90%' }]}>
            <View style={s.serviceHandle} />
            <KeyboardFormScroll keyboardShouldPersistTaps="handled">
              <SwipeSheet onClose={() => setFormItem(null)}>
                <View style={s.sheetHead}>
                  <Text style={s.cardTitle}>
                    {edit ? 'Edit service' : 'Add a service'}
                  </Text>
                  <Pressable
                    accessibilityLabel="Close service editor"
                    style={s.serviceClose}
                    onPress={() => setFormItem(null)}
                  >
                    <Icon name="close" />
                  </Pressable>
                </View>
              </SwipeSheet>
              <Text style={s.muted}>
                Create a new service for your business
              </Text>
              <Text style={s.fieldLabel}>Service name *</Text>
              <TextInput
                style={s.input}
                value={draft.name}
                onChangeText={value => setDraftField('name', value)}
                placeholder="e.g. Air conditioner repair"
              />
              {(
                [
                  [
                    'Pricing format',
                    'pricingFormat',
                    ['Fixed', 'From', 'Per unit', 'Quote'],
                  ],
                  [
                    'How long does it take?',
                    'duration',
                    ['30 mins', '1 hr', '2 hrs', 'Custom'],
                  ],
                  ['Location', 'address', ['Workshop', 'Home service']],
                  [
                    'Availability',
                    'availability',
                    [
                      'Taking booking',
                      'Few slot left',
                      'Fully booked',
                      'By appointment',
                    ],
                  ],
                ] as const
              ).map(([label, field, options]) => (
                <View key={field}>
                  <Text style={[s.fieldLabel, { marginTop: 16 }]}>
                    {label} *
                  </Text>
                  <View style={s.filterChips}>
                    {options.map(option => (
                      <Pressable
                        key={option}
                        style={[
                          s.miniChip,
                          draft[field] === option && {
                            backgroundColor: colors.workspaceMint,
                            borderColor: colors.workspaceGreen,
                          },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{
                          checked:
                            draft[field] === option ||
                            (field === 'duration' &&
                              !!draft.duration &&
                              !options.some(
                                value => value === draft.duration,
                              ) &&
                              option === 'Custom'),
                        }}
                        onPress={() => setDraftField(field, option)}
                      >
                        <Text style={s.miniChipText}>{option}</Text>
                        <View
                          style={[
                            s.choiceDot,
                            draft[field] === option && s.choiceDotOn,
                          ]}
                        />
                      </Pressable>
                    ))}
                  </View>
                  {field === 'duration' &&
                    !!draft.duration &&
                    !['30 mins', '1 hr', '2 hrs'].includes(draft.duration) && (
                      <TextInput
                        style={s.input}
                        value={
                          draft.duration === 'Custom' ? '' : draft.duration
                        }
                        placeholder="e.g. 3 hrs"
                        onChangeText={value =>
                          setDraftField('duration', value || 'Custom')
                        }
                      />
                    )}
                  {field === 'pricingFormat' &&
                    draft.pricingFormat !== 'Quote' && (
                      <TextInput
                        style={s.input}
                        value={draft.price}
                        keyboardType="decimal-pad"
                        onChangeText={value => setDraftField('price', value)}
                        placeholder={
                          draft.pricingFormat === 'From' ? 'From ₦' : '₦0.00'
                        }
                      />
                    )}
                </View>
              ))}
              <Pressable
                style={[s.primaryButton, s.saveHours]}
                onPress={() => {
                  if (
                    !draft.pricingFormat ||
                    !draft.duration ||
                    draft.duration === 'Custom' ||
                    !draft.address ||
                    !draft.availability
                  ) {
                    notify('Complete all service fields');
                    return;
                  }
                  save();
                }}
              >
                <Text style={s.white}>
                  {edit ? 'Save changes' : 'Save service'}
                </Text>
              </Pressable>
            </KeyboardFormScroll>
          </View>
        </View>
      </Modal>
      <Modal
        transparent
        visible={filterOpen}
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}
      >
        <Pressable style={s.scrim} onPress={() => setFilterOpen(false)}>
          <Pressable style={s.filterSheet} onPress={e => e.stopPropagation()}>
            <SwipeSheet onClose={() => setFilterOpen(false)}>
              <View style={s.sheetHead}>
                <Text style={s.cardTitle}>Filter products</Text>
                <Pressable onPress={() => setFilterOpen(false)}>
                  <Icon name="close" size={21} />
                </Pressable>
              </View>
            </SwipeSheet>
            {(['category', 'collection', 'type', 'status'] as const).map(
              key => (
                <View key={key}>
                  <Text style={s.fieldLabel}>{capitalize(key)}</Text>
                  <View style={s.optionsWrap}>
                    {filterOptions(key, categoriesList, collectionsList).map(
                      option => (
                        <Pressable
                          key={option}
                          onPress={() =>
                            setFilterDraft(old => ({ ...old, [key]: option }))
                          }
                          style={[
                            s.optionChip,
                            filterDraft[key] === option && s.optionChipOn,
                          ]}
                        >
                          <Text
                            style={[
                              s.optionText,
                              filterDraft[key] === option && s.optionTextOn,
                            ]}
                          >
                            {option}
                          </Text>
                        </Pressable>
                      ),
                    )}
                  </View>
                </View>
              ),
            )}
            <View style={s.filterButtons}>
              <Pressable
                onPress={() =>
                  setFilterDraft({
                    category: 'All',
                    collection: 'All',
                    type: 'All',
                    status: 'All',
                  })
                }
                style={[s.outlineButton, s.resetButton]}
              >
                <Text style={s.green}>Reset</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setFilter(filterDraft);
                  setFilterOpen(false);
                }}
                style={[s.primaryButton, s.applyButton]}
              >
                <Text style={s.white}>Apply filters</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      <Modal
        transparent
        visible={!!detail}
        animationType="slide"
        onRequestClose={() => setDetail(null)}
      >
        <View style={s.scrim}>
          <SwipeSheet onClose={() => setDetail(null)}>
            <View style={s.detailSheet}>
              <View style={s.sheetHead}>
                <Text style={s.cardTitle}>{detail?.name}</Text>
                <Pressable onPress={() => setDetail(null)}>
                  <Icon name="close" />
                </Pressable>
              </View>
              <Text style={s.muted}>
                {detail?.stock} in stock · Last updated 8 Nov 2026
              </Text>
              <Pressable
                style={s.menuAction}
                onPress={() => {
                  setQuery(detail?.name || '');
                  setDetail(null);
                }}
              >
                <Text style={s.productTitle}>View products</Text>
              </Pressable>
              <Pressable
                style={s.menuAction}
                onPress={() => {
                  if (detail) openEdit(detail);
                  setDetail(null);
                }}
              >
                <Text style={s.productTitle}>
                  Edit {detail?.type.toLowerCase()}
                </Text>
              </Pressable>
              <Pressable
                style={s.menuAction}
                onPress={() =>
                  notify('Delete item', 'This item will be removed.', [
                    { text: 'Cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => {
                        const id = detail?.id;
                        setDetail(null);
                        if (!id || !businessId) return;
                        catalogueApi
                          .remove(businessId, id)
                          .then(() =>
                            setItems(old => old.filter(x => x.id !== id)),
                          )
                          .catch(e =>
                            toast.error(
                              'Could not delete',
                              e instanceof Error ? e.message : undefined,
                            ),
                          );
                      },
                    },
                  ])
                }
              >
                <Text style={s.deleteText}>
                  Delete {detail?.type.toLowerCase()}
                </Text>
              </Pressable>
            </View>
          </SwipeSheet>
        </View>
      </Modal>
      <Modal
        transparent
        visible={!!menu}
        animationType="slide"
        onRequestClose={() => setMenu(null)}
      >
        <View style={s.scrim}>
          <SwipeSheet onClose={() => setMenu(null)}>
            <View style={s.detailSheet}>
              <View style={s.sheetHead}>
                <Text style={s.cardTitle}>{menu?.name}</Text>
                <Pressable onPress={() => setMenu(null)}>
                  <Icon name="close" />
                </Pressable>
              </View>
              <Text style={s.muted}>
                {menu?.stock} products · Last updated 8 Nov 2026
              </Text>
              <Pressable
                style={s.menuAction}
                onPress={() => {
                  setQuery(menu?.name || '');
                  setSegment('Product');
                  setMenu(null);
                }}
              >
                <Text style={s.productTitle}>View products</Text>
              </Pressable>
              <Pressable
                style={s.menuAction}
                onPress={() => {
                  setGroupEditor(
                    segment === 'Collection' ? 'Collection' : 'Category',
                  );
                  setEditingGroup(menu?.name || null);
                  setGroupName(menu?.name || '');
                  setMenu(null);
                }}
              >
                <Text style={s.productTitle}>Edit {segment.toLowerCase()}</Text>
              </Pressable>
              <Pressable
                style={s.menuAction}
                onPress={() =>
                  notify(
                    `Delete ${segment.toLowerCase()}`,
                    `Delete ${menu?.name}?`,
                    [
                      { text: 'Cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => {
                          const setter =
                            segment === 'Category'
                              ? setCategoriesList
                              : setCollectionsList;
                          setter(old =>
                            old.filter(value => value !== menu?.name),
                          );
                          setMenu(null);
                        },
                      },
                    ],
                  )
                }
              >
                <Text style={s.deleteText}>Delete {segment.toLowerCase()}</Text>
              </Pressable>
            </View>
          </SwipeSheet>
        </View>
      </Modal>
      <Modal
        visible={collectionDetail !== null && groupEditor === null}
        onRequestClose={() => setCollectionDetail(null)}
      >
        <SafeAreaView style={s.safe}>
          <ScrollView contentContainerStyle={s.formContent}>
            <Pressable onPress={() => setCollectionDetail(null)}>
              <Text style={s.green}>‹ Back to collections</Text>
            </Pressable>
            <Text style={s.eyebrow}>MANUALLY CURATED COLLECTION</Text>
            <Text style={s.pageTitle}>{collectionDetail}</Text>
            {collectionDetail && (
              <>
                <Text style={s.muted}>
                  {collectionDrafts[collectionDetail]?.description}
                </Text>
                <Pressable
                  style={s.addButton}
                  onPress={() => startCollection(collectionDetail)}
                >
                  <Text style={s.white}>Edit Collection</Text>
                </Pressable>
                <Text style={s.cardTitle}>
                  Products in this collection (
                  {members(collectionDetail).length})
                </Text>
                {members(collectionDetail).map(item => (
                  <View key={item.id} style={s.collectionCard}>
                    {!!(item.media?.length || item.image) && (
                      <Image
                        source={
                          item.media?.[0]
                            ? { uri: item.media[0].uri }
                            : item.image
                        }
                        style={s.collectionImage}
                      />
                    )}
                    <Text style={s.productTitle}>{item.name}</Text>
                    <Text style={s.muted}>{item.category}</Text>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={groupEditor === 'Collection'}
        onRequestClose={() => setGroupEditor(null)}
      >
        <SafeAreaView style={s.safe}>
          <KeyboardFormScroll
            contentContainerStyle={s.formContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={s.pageTitle}>
              {editingGroup ? 'Edit collection' : 'Create collection'}
            </Text>
            <Text style={s.muted}>
              Bring products together for a purpose, a season or a campaign.
            </Text>
            <View style={s.card}>
              <Text style={s.cardTitle}>Collection details</Text>
              <Text style={s.fieldLabel}>Collection name *</Text>
              <TextInput
                value={groupName}
                onChangeText={setGroupName}
                style={s.input}
              />
              <Text style={s.fieldLabel}>Description (optional)</Text>
              <TextInput
                value={collectionDescription}
                onChangeText={setCollectionDescription}
                multiline
                style={[s.input, { minHeight: 82 }]}
              />
              <Pressable
                onPress={async () => {
                  try {
                    const file = await pickSetupImage();
                    if (file) setCollectionCover(file.uri);
                  } catch {
                    notify('Could not add cover image');
                  }
                }}
              >
                <Text style={s.green}>
                  {collectionCover
                    ? 'Replace cover image'
                    : 'Choose cover image'}
                </Text>
              </Pressable>
              {!!collectionCover && (
                <Image
                  source={{ uri: collectionCover }}
                  style={s.collectionImage}
                />
              )}
            </View>
            <View style={s.card}>
              <Text style={s.cardTitle}>Products in this collection</Text>
              <Text style={s.muted}>{collectionIds.length} selected</Text>
              <Pressable onPress={() => setBrowsing(!browsing)}>
                <Text style={s.green}>
                  {browsing ? 'Done selecting' : 'Browse and select products'}
                </Text>
              </Pressable>
              {items
                .filter(item => browsing || collectionIds.includes(item.id))
                .map(item => (
                  <Pressable
                    key={item.id}
                    style={s.optionRow}
                    onPress={() =>
                      setCollectionIds(old =>
                        old.includes(item.id)
                          ? old.filter(id => id !== item.id)
                          : [...old, item.id],
                      )
                    }
                  >
                    <Text style={s.productTitle}>
                      {collectionIds.includes(item.id) ? '✓ ' : '+ '}
                      {item.name}
                    </Text>
                    <Text style={s.muted}>{item.category}</Text>
                  </Pressable>
                ))}
            </View>
            <Pressable style={s.addButton} onPress={saveGroup}>
              <Text style={s.white}>
                {editingGroup ? 'Save changes' : 'Create Collection'}
              </Text>
            </Pressable>
            <Pressable onPress={() => setGroupEditor(null)}>
              <Text style={s.green}>Cancel</Text>
            </Pressable>
          </KeyboardFormScroll>
        </SafeAreaView>
      </Modal>
      <Modal
        transparent
        visible={groupEditor === 'Category'}
        animationType="slide"
        onRequestClose={() => setGroupEditor(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={s.scrim}
        >
          <SwipeSheet onClose={() => setGroupEditor(null)}>
            <View style={s.filterSheet}>
              <View style={s.sheetHead}>
                <Text style={s.cardTitle}>
                  {editingGroup
                    ? `Edit ${groupEditor?.toLowerCase()}`
                    : `Add ${groupEditor?.toLowerCase()}`}
                </Text>
                <Pressable onPress={() => setGroupEditor(null)}>
                  <Icon name="close" />
                </Pressable>
              </View>
              <Text style={s.fieldLabel}>{groupEditor} name</Text>
              <TextInput
                value={groupName}
                onChangeText={setGroupName}
                placeholder={`Enter ${groupEditor?.toLowerCase()} name`}
                placeholderTextColor={colors.muted}
                style={s.input}
                autoFocus
              />
              <Pressable
                onPress={saveGroup}
                style={[s.primaryButton, s.saveHours]}
              >
                <Text style={s.white}>
                  {editingGroup
                    ? 'Save changes'
                    : `Add ${groupEditor?.toLowerCase()}`}
                </Text>
              </Pressable>
            </View>
          </SwipeSheet>
        </KeyboardAvoidingView>
      </Modal>
      <Modal
        transparent
        visible={fieldPicker !== null}
        animationType="slide"
        onRequestClose={() => setFieldPicker(null)}
      >
        <View style={s.scrim}>
          <SwipeSheet onClose={() => setFieldPicker(null)}>
            <View style={s.filterSheet}>
              <View style={s.sheetHead}>
                <Text style={s.cardTitle}>Select {fieldPicker}</Text>
                <Pressable onPress={() => setFieldPicker(null)}>
                  <Icon name="close" />
                </Pressable>
              </View>
              {(fieldPicker === 'category'
                ? categoriesList
                : fieldPicker === 'collection'
                ? collectionsList
                : fieldPicker === 'duration'
                ? ['30 minutes', '1 hour', '2 hours', 'Half day', 'Full day']
                : ['1 person', '2 people', '5 people', '10 people', 'Unlimited']
              ).map(value => (
                <Pressable
                  key={value}
                  style={s.optionRow}
                  onPress={() => {
                    if (fieldPicker === 'category')
                      setDraftField('category', value);
                    else if (fieldPicker === 'collection')
                      setDraftField('collection', value);
                    else if (fieldPicker === 'duration')
                      setDraftField('duration', value);
                    else setDraftField('capacity', value);
                    setFieldPicker(null);
                  }}
                >
                  <Text style={s.optionText}>{value}</Text>
                </Pressable>
              ))}
            </View>
          </SwipeSheet>
        </View>
      </Modal>
      <Modal
        transparent
        visible={hoursOpen}
        animationType="slide"
        onRequestClose={() => setHoursOpen(false)}
      >
        <View style={s.scrim}>
          <SwipeSheet onClose={() => setHoursOpen(false)}>
            <View style={s.filterSheet}>
              <View style={s.sheetHead}>
                <View>
                  <Text style={s.cardTitle}>Edit hours</Text>
                  <Text style={s.muted}>
                    Set when customers can book this service.
                  </Text>
                </View>
                <Pressable onPress={() => setHoursOpen(false)}>
                  <Icon name="close" />
                </Pressable>
              </View>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                (day, i) => (
                  <View key={day} style={s.hourEdit}>
                    <Switch
                      value={hours[i]}
                      onValueChange={value =>
                        setHours(old =>
                          old.map((v, n) => (n === i ? value : v)),
                        )
                      }
                      trackColor={{ true: colors.workspaceGreen }}
                    />
                    <Text style={s.hourDay}>{day}</Text>
                    <Text style={s.hourTime}>
                      {hours[i] ? '09:00 AM  –  05:00 PM' : 'Closed'}
                    </Text>
                  </View>
                ),
              )}
              <Pressable
                onPress={() => setHoursOpen(false)}
                style={[s.primaryButton, s.saveHours]}
              >
                <Text style={s.white}>Save hours</Text>
              </Pressable>
            </View>
          </SwipeSheet>
        </View>
      </Modal>
    </SafeAreaView>
  );

  function cycle(key: keyof typeof filter) {
    const choices = filterOptions(key, categoriesList, collectionsList);
    const current = choices.indexOf(filter[key]);
    setFilter(old => ({
      ...old,
      [key]: choices[(current + 1) % choices.length],
    }));
  }
}

function blankItem(type: ProductType): InventoryItem {
  return {
    id: '',
    name: '',
    description: '',
    category: '',
    collection: '',
    type,
    price: '',
    stock: '0',
    status: 'Draft',
    sku: '',
    image: productPlaceholder,
  };
}
function money(value: string) {
  const number = Number(value);
  return number ? `₦${number.toLocaleString('en-NG')}` : '₦0.00';
}
function capitalize(value: string) {
  return value[0].toUpperCase() + value.slice(1);
}
function filterOptions(
  key: 'category' | 'collection' | 'type' | 'status',
  categoryOptions: string[] = [],
  collectionOptions: string[] = [],
): string[] {
  return key === 'category'
    ? ['All', ...categoryOptions]
    : key === 'collection'
    ? ['All', ...collectionOptions]
    : key === 'type'
    ? ['All', 'Product', 'Service']
    : ['All', 'Active', 'Draft', 'Out of stock'];
}
function Card({ children }: { children: React.ReactNode }) {
  return <View style={s.card}>{children}</View>;
}
function Field({
  label,
  value,
  placeholder,
  onChangeText,
  multiline,
  keyboardType,
  hint,
}: {
  label: string;
  value?: string;
  placeholder?: string;
  onChangeText: (value: string) => void;
  multiline?: boolean;
  keyboardType?: 'decimal-pad' | 'number-pad';
  hint?: string;
}) {
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[s.input, multiline && s.textArea]}
      />
      {hint && <Text style={s.hint}>ⓘ {hint}</Text>}
    </View>
  );
}
function Badge({ label }: { label: string }) {
  return (
    <Text
      style={[
        s.badge,
        label === 'Draft' && s.badgeDraft,
        label === 'Out of stock' && s.badgeOut,
      ]}
    >
      {label}
    </Text>
  );
}
function DetailHeader({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}) {
  return (
    <View style={s.detailHeader}>
      <Pressable onPress={onBack} style={s.backCircle}>
        <Icon name="back" size={21} />
      </Pressable>
      <Text style={s.detailHeaderTitle}>{title}</Text>
    </View>
  );
}
function InventoryRow({
  item,
  onPress,
  onMenu,
}: {
  item: InventoryItem;
  onPress: () => void;
  onMenu: () => void;
}) {
  return (
    <Pressable onPress={onPress} onLongPress={onMenu} style={s.inventoryRow}>
      {!item.media?.length && item.image === productPlaceholder ? (
        <View style={[s.rowImage, s.imagePlaceholder]}>
          <Image
            source={productPlaceholder}
            style={s.productPlaceholderIcon}
            resizeMode="contain"
          />
        </View>
      ) : (
        <Image
          source={item.media?.[0] ? { uri: item.media[0].uri } : item.image}
          style={s.rowImage}
          resizeMode="cover"
        />
      )}
      <View style={s.rowCopy}>
        <Text style={s.productTitle}>{item.name}</Text>
        <Text style={s.muted}>
          {item.sku} · {item.category}
        </Text>
        <Text style={s.muted}>
          {item.stock || 0} in stock
          {item.options?.length ? ` · ${item.options.length} options` : ''}
        </Text>
      </View>
      <View style={s.rowEnd}>
        <Text style={s.price}>{money(item.price)}</Text>
        <Text
          style={[
            s.badge,
            item.status === 'Out of stock' && s.badgeOut,
            item.status === 'Draft' && s.badgeDraft,
          ]}
        >
          {item.status === 'Active'
            ? 'In stock'
            : item.status === 'Out of stock'
            ? 'Sold out'
            : 'Draft'}
        </Text>
      </View>
    </Pressable>
  );
}
function InventoryTile({
  item,
  onPress,
  onMenu,
}: {
  item: InventoryItem;
  onPress: () => void;
  onMenu: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={s.tile}>
      <View style={s.tileFrame}>
        {!item.media?.length && item.image === productPlaceholder ? (
          <View style={[s.tileImage, s.imagePlaceholder]}>
            <Image
              source={productPlaceholder}
              style={s.productPlaceholderIcon}
              resizeMode="contain"
            />
          </View>
        ) : (
          <Image
            source={item.media?.[0] ? { uri: item.media[0].uri } : item.image}
            style={s.tileImage}
            resizeMode="cover"
          />
        )}
      </View>
      <View style={s.tileBody}>
        <View style={s.tileTitleRow}>
          <Text style={s.productTitle} numberOfLines={2}>
            {item.name}
          </Text>
          <Pressable onPress={onMenu}>
            <Text>•••</Text>
          </Pressable>
        </View>
        <Text style={s.price}>{money(item.price)}</Text>
        <Text style={s.muted}>{item.stock} in stock</Text>
        <Text style={s.muted}>
          {item.category} · {item.type}
        </Text>
        <Text style={s.green}>{item.collection} +1</Text>
        <Badge label={item.status} />
      </View>
    </Pressable>
  );
}
function MiniChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.miniChip}>
      <Text style={s.miniChipText} numberOfLines={1}>
        {label}
      </Text>
      <Icon name="down" size={14} />
    </Pressable>
  );
}
function GroupCard({
  group,
  onPress,
}: {
  group: { name: string; count: number; date: string; description: string };
  onPress: () => void;
}) {
  return (
    <View style={s.groupCard}>
      <View style={s.groupHead}>
        <View style={s.rowCopy}>
          <Text style={s.productTitle}>{group.name}</Text>
          <Text style={s.muted}>{group.description}</Text>
        </View>
        <Pressable onPress={onPress} style={s.moreCircle}>
          <Text>•••</Text>
        </Pressable>
      </View>
      <View style={s.groupFooter}>
        <View>
          <Text style={s.muted}>Products</Text>
          <Text style={s.price}>{group.count}</Text>
        </View>
        <View>
          <Text style={s.muted}>Last updated</Text>
          <Text style={s.price}>{group.date}</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  collectionSearch: { marginVertical: 12 },
  collectionCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 10,
    gap: 4,
    marginBottom: 12,
  },
  collectionImage: {
    width: '100%',
    aspectRatio: 3.1,
    borderRadius: 8,
    marginBottom: 4,
  },
  collectionActions: { flexDirection: 'row', gap: 20, paddingTop: 5 },
  safe: { flex: 1, backgroundColor: colors.workspaceCanvas },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  areaTabs: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 16,
  },
  areaTab: { alignItems: 'center', paddingBottom: 10 },
  areaText: { color: colors.muted, fontSize: 14, fontWeight: '500' },
  areaActive: { color: colors.workspaceGreen, fontWeight: '700' },
  underline: {
    height: 2,
    alignSelf: 'stretch',
    backgroundColor: colors.workspaceGreen,
    marginTop: 9,
  },
  eyebrow: {
    color: colors.workspaceGreen,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 3,
  },
  pageTitle: {
    color: colors.forest,
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '700',
    marginTop: 4,
  },
  mutedLarge: {
    color: colors.workspaceMuted,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 6,
    marginBottom: 18,
  },
  muted: { color: colors.workspaceMuted, fontSize: 13, lineHeight: 19 },
  addButton: {
    height: 54,
    backgroundColor: colors.workspaceGreen,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 15,
  },
  addServiceLink: {
    alignSelf: 'flex-end',
    marginTop: -7,
    marginBottom: 12,
    paddingVertical: 3,
  },
  white: { color: colors.white, fontWeight: '600', fontSize: 15 },
  addButtonIcon: { width: 21, height: 21 },
  segments: {
    height: 42,
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    gap: 22,
    marginBottom: 15,
  },
  segment: { alignItems: 'center', justifyContent: 'center' },
  segmentText: { color: colors.muted, fontSize: 15 },
  segmentOn: { color: colors.workspaceGreen, fontWeight: '700' },
  segmentLine: {
    position: 'absolute',
    bottom: -1,
    height: 2,
    backgroundColor: colors.workspaceGreen,
    width: '100%',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginBottom: 12,
  },
  pill: {
    height: 40,
    paddingHorizontal: 13,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#D1D8E0',
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  pillText: { fontSize: 13, color: colors.ink },
  serviceHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CCD2DB',
    alignSelf: 'center',
    marginBottom: 10,
  },
  serviceClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F6F8',
  },
  choiceDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#E1E5E9',
  },
  choiceDotOn: {
    backgroundColor: colors.white,
    borderWidth: 4,
    borderColor: colors.workspaceGreen,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 9,
    marginBottom: 14,
  },
  statCard: {
    width: '48.5%',
    height: 72,
    padding: 12,
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E0EAE3',
    borderRadius: 15,
  },
  statLabel: { fontSize: 12, color: colors.muted },
  statValue: { fontSize: 19, fontWeight: '700', color: colors.ink },
  searchRow: {
    height: 46,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#D1D8E0',
    backgroundColor: colors.white,
    paddingLeft: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    paddingHorizontal: 7,
    color: colors.ink,
    fontSize: 14,
  },
  filterButton: {
    width: 46,
    height: 44,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#D1D8E0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterGlyph: { width: 19, height: 19 },
  formUploadIcon: { width: 25, height: 25 },
  productPlaceholderIcon: { width: 26, height: 26 },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.workspaceMint,
  },
  viewGlyph: { fontSize: 20, color: colors.ink },
  filterChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 14,
  },
  miniChip: {
    minHeight: 37,
    paddingHorizontal: 11,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D1D8E0',
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniChipText: { fontSize: 12, color: colors.ink },
  resultRow: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  viewSwitch: {
    height: 36,
    flexDirection: 'row',
    backgroundColor: '#EDF0EE',
    borderRadius: 11,
    padding: 3,
  },
  viewButton: {
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  viewActive: { backgroundColor: colors.white, elevation: 1 },
  inventoryRow: {
    minHeight: 108,
    padding: 11,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 11,
  },
  rowImage: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: colors.workspaceMint,
  },
  rowCopy: { flex: 1, minWidth: 0, gap: 3 },
  productTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  price: { fontSize: 14, fontWeight: '700', color: colors.ink, marginTop: 3 },
  rowEnd: { minWidth: 72, alignItems: 'flex-end', gap: 6 },
  badge: {
    overflow: 'hidden',
    borderRadius: 15,
    backgroundColor: '#E7F2E9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    color: colors.workspaceGreen,
    fontSize: 12,
  },
  badgeDraft: { backgroundColor: '#F0F1F1', color: colors.muted },
  badgeOut: { backgroundColor: '#FDECEF', color: '#DA2446' },
  sku: { color: colors.workspaceMuted, fontSize: 12 },
  moreButton: { paddingHorizontal: 5 },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  tile: {
    width: '48.7%',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  tileFrame: {
    alignSelf: 'stretch',
    aspectRatio: 1.8,
    overflow: 'hidden',
    backgroundColor: colors.workspaceMint,
  },
  tileImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  tileBody: { padding: 10, gap: 4 },
  tileTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 3,
  },
  empty: {
    minHeight: 320,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderColor: colors.border,
    borderWidth: 1,
  },
  emptyImage: { width: 140, height: 140 },
  tip: {
    padding: 14,
    borderRadius: 15,
    backgroundColor: '#E4EFE6',
    marginTop: 12,
    marginBottom: 20,
    gap: 4,
  },
  resultText: { fontSize: 14, color: colors.muted, marginBottom: 12 },
  groupCard: {
    padding: 15,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    marginBottom: 12,
  },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  moreCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupFooter: {
    borderTopWidth: 1,
    borderColor: colors.border,
    marginTop: 11,
    paddingTop: 11,
    flexDirection: 'row',
    gap: 25,
  },
  safeArea: { flex: 1 },
  formContent: { padding: 16, paddingBottom: 22, gap: 14 },
  detailHeader: {
    height: 60,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 12,
  },
  backCircle: {
    height: 40,
    width: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailHeaderTitle: { fontSize: 17, fontWeight: '600', color: colors.ink },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 16,
    gap: 11,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#183128',
    marginBottom: 1,
  },
  field: { gap: 8, marginTop: 10 },
  fieldLabel: { fontSize: 15, color: colors.ink, marginTop: 7 },
  input: {
    minHeight: 54,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 15,
  },
  textArea: { height: 116, paddingTop: 14 },
  hint: { fontSize: 12, color: colors.muted },
  twoCols: { flexDirection: 'row', gap: 10 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  previewImage: { width: '100%', height: 180, borderRadius: 15, marginTop: 8 },
  previewTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  green: { color: colors.workspaceGreen, fontSize: 15, fontWeight: '600' },
  uploadBox: {
    minHeight: 150,
    borderRadius: 17,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D9E5DC',
    backgroundColor: colors.workspaceMint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    padding: 12,
  },
  uploadText: { color: colors.muted, fontSize: 14 },
  thumbRow: { flexDirection: 'row', gap: 7, marginTop: 9 },
  thumb: { width: 62, height: 62, borderRadius: 10 },
  pickerField: {
    height: 54,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
  },
  pickerText: { fontSize: 15, color: colors.muted },
  tagBox: {
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: '#EEF2EF',
    justifyContent: 'center',
    paddingHorizontal: 13,
    color: colors.muted,
    overflow: 'hidden',
  },
  outlineButton: {
    minHeight: 48,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.workspaceGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  footer: {
    minHeight: 72,
    padding: 11,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    flexDirection: 'row',
    gap: 9,
  },
  footerButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButton: {
    backgroundColor: colors.workspaceGreen,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateRow2: { flexDirection: 'row', gap: 8 },
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(4,25,16,0.42)',
    justifyContent: 'flex-end',
  },
  filterSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    paddingBottom: 30,
    maxHeight: '90%',
  },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 8,
    marginBottom: 9,
  },
  optionChip: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  optionChipOn: { backgroundColor: colors.forest, borderColor: colors.forest },
  optionText: { color: colors.muted, fontSize: 14 },
  optionTextOn: { color: colors.white },
  filterButtons: { flexDirection: 'row', gap: 9, marginTop: 8 },
  resetButton: { width: 110, flexDirection: 'row' },
  applyButton: { flex: 1, minHeight: 50 },
  detailSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    paddingBottom: 35,
  },
  menuAction: {
    minHeight: 66,
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderTopWidth: 1,
    borderColor: colors.border,
    marginTop: 4,
  },
  deleteText: { fontSize: 16, color: '#E52246' },
  optionRow: {
    minHeight: 50,
    borderTopWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  optionText2: { fontSize: 15, color: colors.ink },
  hourRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 29,
    gap: 10,
  },
  hourDay: { width: 30, color: colors.ink, fontSize: 14 },
  hourTime: {
    color: colors.ink,
    fontSize: 13,
    backgroundColor: '#F4F6F7',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  hourEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 47,
  },
  saveHours: { height: 50, marginTop: 10 },
});
