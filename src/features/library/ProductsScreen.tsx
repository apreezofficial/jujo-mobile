import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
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
import { colors } from '../../theme';
import { pickSetupImage } from '../onboarding/media';
import type { LocalMedia } from '../onboarding/model';
import {
  BottomNavigation,
  WorkspaceHeader,
  type WorkspaceTab,
} from '../home/WorkspaceChrome';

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
  stock: string;
  status: 'Active' | 'Draft' | 'Out of stock';
  sku: string;
  image: number;
  address?: string;
  duration?: string;
  capacity?: string;
};

const defaultCategories = [
  'Home & Living',
  'Services',
  'Electronics',
  'Home appliances',
  'Fashion & Clothing',
];
const defaultCollections = [
  'Everyday objects',
  'Studio experiences',
  'Earthy edit',
  'Best Sellers',
  'Gifting edit',
  'Vehicle',
];
const productPlaceholder = require('../../assets/figma/shopping-bag-01.png');
const seed: InventoryItem[] = [
  {
    id: 'FRM-001',
    name: 'Sculpture vase',
    description: 'A sculptural home for your favourite stems.',
    category: 'Home & Living',
    collection: 'Everyday objects',
    type: 'Product',
    price: '24800',
    stock: '24',
    status: 'Active',
    sku: 'FRM-001',
    image: require('../../assets/library/studio.jpg'),
  },
  {
    id: 'FRM-002',
    name: 'Ceramic bowl',
    description: 'Hand-finished terracotta bowls for everyday meals.',
    category: 'Home & Living',
    collection: 'Everyday objects',
    type: 'Product',
    price: '15500',
    stock: '30',
    status: 'Active',
    sku: 'FRM-002',
    image: require('../../assets/library/party.jpg'),
  },
  {
    id: 'FRM-003',
    name: 'Wall art print',
    description: 'A warm print for a considered home.',
    category: 'Home & Living',
    collection: 'Earthy edit',
    type: 'Product',
    price: '8200',
    stock: '50',
    status: 'Active',
    sku: 'FRM-003',
    image: require('../../assets/library/flyer.jpg'),
  },
  {
    id: 'FRM-004',
    name: 'Wheel balancing',
    description: 'Wheel balancing and alignment service.',
    category: 'Services',
    collection: 'Vehicle',
    type: 'Service',
    price: '45000',
    stock: '2',
    status: 'Active',
    sku: 'FRM-004',
    image: require('../../assets/library/party.jpg'),
    address: '18 Orchard Lane, Victoria Island, Lagos',
    duration: '1 hour',
    capacity: '1 vehicle',
  },
  {
    id: 'FRM-005',
    name: 'Throw pillow',
    description: 'Soft woven throw pillow, made in Lagos.',
    category: 'Home & Living',
    collection: 'Gifting edit',
    type: 'Product',
    price: '4600',
    stock: '100',
    status: 'Draft',
    sku: 'FRM-005',
    image: require('../../assets/library/tote.jpg'),
  },
  {
    id: 'FRM-006',
    name: 'Decorative mirror',
    description: 'Handmade mirror for a bright space.',
    category: 'Home & Living',
    collection: 'Earthy edit',
    type: 'Product',
    price: '0',
    stock: '0',
    status: 'Out of stock',
    sku: 'FRM-006',
    image: require('../../assets/library/dress.jpg'),
  },
  {
    id: 'FRM-007',
    name: 'Everyday mug',
    description: 'A handmade speckled ceramic mug.',
    category: 'Home & Living',
    collection: 'Everyday objects',
    type: 'Product',
    price: '28000',
    stock: '24',
    status: 'Active',
    sku: 'FRM-007',
    image: require('../../assets/library/tote.jpg'),
  },
  {
    id: 'FRM-008',
    name: 'Terracotta bowls',
    description: 'Stacked terracotta serving bowls.',
    category: 'Home & Living',
    collection: 'Best Sellers',
    type: 'Product',
    price: '15500',
    stock: '30',
    status: 'Active',
    sku: 'FRM-008',
    image: require('../../assets/library/party.jpg'),
  },
  {
    id: 'FRM-009',
    name: 'Portable speaker',
    description: 'Compact speaker with rich sound.',
    category: 'Electronics',
    collection: 'Best Sellers',
    type: 'Product',
    price: '32000',
    stock: '8',
    status: 'Active',
    sku: 'FRM-009',
    image: require('../../assets/library/jollof.jpg'),
  },
  {
    id: 'FRM-010',
    name: 'Sculpture vase · Large',
    description: 'Large hand-thrown ivory vase.',
    category: 'Home & Living',
    collection: 'Everyday objects',
    type: 'Product',
    price: '38000',
    stock: '6',
    status: 'Active',
    sku: 'FRM-010',
    image: require('../../assets/library/studio.jpg'),
  },
];

export function ProductsScreen({
  name,
  onOpenBusiness,
  onSelectTab,
  onOpenStudio,
  onArea,
}: {
  name: string;
  onOpenBusiness: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenStudio: () => void;
  onArea: (area: Area) => void;
}) {
  const [items, setItems] = useState(seed);
  const [categoriesList, setCategoriesList] = useState(defaultCategories);
  const [collectionsList, setCollectionsList] = useState(defaultCollections);
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [segment, setSegment] = useState<'Product' | 'Category' | 'Collection'>(
    'Product',
  );
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState({
    category: 'All',
    collection: 'All',
    type: 'All',
    status: 'All',
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const [formItem, setFormItem] = useState<InventoryItem | null>(null);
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
  const [tracked, setTracked] = useState(false);
  const [media, setMedia] = useState<LocalMedia[]>([]);
  const [groupEditor, setGroupEditor] = useState<
    'Category' | 'Collection' | null
  >(null);
  const [groupName, setGroupName] = useState('');
  const [editingGroup, setEditingGroup] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      items.filter(
        item =>
          `${item.name} ${item.category} ${item.collection} ${item.sku}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (filter.category === 'All' || item.category === filter.category) &&
          (filter.collection === 'All' ||
            item.collection === filter.collection) &&
          (filter.type === 'All' || item.type === filter.type) &&
          (filter.status === 'All' || item.status === filter.status),
      ),
    [filter, items, query],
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
    setFormType(type);
    setEdit(false);
    setDraft(blankItem(type));
    setMedia([]);
    setTracked(false);
    setFormItem(blankItem(type));
  }
  function openEdit(item: InventoryItem) {
    setDraft({ ...item });
    setFormType(item.type);
    setEdit(true);
    setMedia([]);
    setTracked(true);
    setFormItem(item);
  }
  async function pickMedia() {
    try {
      const file = await pickSetupImage();
      if (file) setMedia(previous => [...previous, file].slice(0, 8));
    } catch (error) {
      Alert.alert(
        'Could not add image',
        error instanceof Error ? error.message : 'Choose an image under 5 MB.',
      );
    }
  }
  function save() {
    if (!draft.name.trim() || !draft.price.trim()) {
      Alert.alert(
        'Complete required fields',
        `${formType} name and price are required.`,
      );
      return;
    }
    const result = {
      ...draft,
      id: edit ? draft.id : `FRM-${String(items.length + 1).padStart(3, '0')}`,
      sku: edit
        ? draft.sku
        : `FRM-${String(items.length + 1).padStart(3, '0')}`,
      status: draft.status as InventoryItem['status'],
    };
    setItems(old =>
      edit
        ? old.map(item => (item.id === draft.id ? result : item))
        : [result, ...old],
    );
    setFormItem(null);
    Alert.alert(
      edit ? 'Changes saved' : `${formType} saved`,
      'Saved to this local catalogue preview.',
    );
  }
  function setDraftField(key: keyof InventoryItem, value: string) {
    setDraft(old => ({ ...old, [key]: value }));
  }
  function saveGroup() {
    const value = groupName.trim();
    if (!value || !groupEditor) return;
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
      {formItem ? (
        <>
          <DetailHeader
            title={`${edit ? 'Edit' : 'Add'} ${formType.toLowerCase()}`}
            onBack={() => setFormItem(null)}
          />
          <ScrollView
            contentContainerStyle={s.formContent}
            keyboardShouldPersistTaps="handled"
          >
            {edit && (
              <Card>
                <Text style={s.cardTitle}>Catalogue preview</Text>
                <Image
                  source={draft.image}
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
            )}
            <Card>
              <Text style={s.cardTitle}>{formType} information</Text>
              <Text style={s.muted}>
                Tell customers what makes your {formType.toLowerCase()} special.
              </Text>
              <Field
                label={`${formType} name *`}
                value={draft.name}
                placeholder={`Enter ${formType.toLowerCase()} name`}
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
                value={draft.price ? `₦${draft.price}` : ''}
                keyboardType="decimal-pad"
                placeholder="₦0.00"
                onChangeText={value =>
                  setDraftField('price', value.replace(/[^\d.]/g, ''))
                }
              />
              {formType === 'Product' ? (
                <>
                  <View style={s.twoCols}>
                    <Field
                      label="Compare-at price"
                      value=""
                      keyboardType="decimal-pad"
                      placeholder="₦0.00"
                      onChangeText={() => {}}
                    />
                    <Field
                      label="Stock available"
                      value={draft.stock}
                      keyboardType="number-pad"
                      placeholder="0"
                      onChangeText={value => setDraftField('stock', value)}
                    />
                  </View>
                  <View style={s.switchRow}>
                    <Switch
                      value={tracked}
                      onValueChange={setTracked}
                      trackColor={{ true: colors.primary }}
                    />
                    <Text style={s.fieldLabel}>Track inventory</Text>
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
          </ScrollView>
          <View style={s.footer}>
            <Pressable
              onPress={() => setFormItem(null)}
              style={[s.footerButton, s.outlineButton]}
            >
              <Icon name="closeCircle" size={20} color={colors.primary} />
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
            <Text style={s.eyebrow}>BUSINESS INVENTORY</Text>
            <Text style={s.pageTitle}>Products &amp; services</Text>
            <Text style={s.mutedLarge}>
              {segment === 'Category'
                ? 'Your categories, your way. Classify each product in one business-owned category.'
                : segment === 'Collection'
                ? 'Group related products and services into collections.'
                : 'Give JUJO accurate descriptions, prices and visual references for everything your business offers.'}
            </Text>
            <Pressable
              onPress={() => {
                if (segment === 'Product') openNew();
                else {
                  setGroupEditor(segment);
                  setEditingGroup(null);
                  setGroupName('');
                }
              }}
              style={s.addButton}
            >
              <Icon name="plus" color={colors.white} />
              <Text style={s.white}>
                {segment === 'Product'
                  ? 'Add new product'
                  : `Add ${segment.toLowerCase()}`}
              </Text>
            </Pressable>
            {segment === 'Product' && (
              <Pressable
                onPress={() => openNew('Service')}
                style={s.addServiceLink}
              >
                <Text style={s.green}>Add a service instead</Text>
              </Pressable>
            )}
            <View style={s.segments}>
              {(['Product', 'Category', 'Collection'] as const).map(label => (
                <Pressable
                  key={label}
                  onPress={() => setSegment(label)}
                  style={s.segment}
                >
                  <Text
                    style={[s.segmentText, segment === label && s.segmentOn]}
                  >
                    {label}
                  </Text>
                  {segment === label && <View style={s.segmentLine} />}
                </Pressable>
              ))}
            </View>
            {segment === 'Product' ? (
              <>
                <View style={s.dateRow}>
                  <Text style={s.muted}>Filter by:</Text>
                  <Pressable
                    style={s.pill}
                    onPress={() =>
                      Alert.alert(
                        'Filter by',
                        'Choose Last 7 days, Last 30 days, or All time.',
                      )
                    }
                  >
                    <Text style={s.pillText}>Last 7 days</Text>
                    <Icon name="down" size={16} />
                  </Pressable>
                </View>
                <View style={s.statsGrid}>
                  {[
                    ['Products', '24'],
                    ['Active', '20'],
                    ['Drafts', '3'],
                    ['Out of stock', '1'],
                    ['Categories', '5'],
                    ['Collections', '7'],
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
                    label={`Collection: ${filter.collection}`}
                    onPress={() => cycle('collection')}
                  />
                  <MiniChip
                    label={`Type: ${filter.type}`}
                    onPress={() => cycle('type')}
                  />
                  <MiniChip
                    label={`Status: ${filter.status}`}
                    onPress={() => cycle('status')}
                  />
                </View>
                <View style={s.resultRow}>
                  <Text style={s.muted}>
                    Showing {Math.min(filtered.length, 6)} of 24 products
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
                    filtered
                      .slice(0, 6)
                      .map(item => (
                        <InventoryRow
                          key={item.id}
                          item={item}
                          onPress={() => setDetail(item)}
                          onMenu={() => setMenu(item)}
                        />
                      ))
                  ) : (
                    <View style={s.productGrid}>
                      {filtered.slice(0, 6).map(item => (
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
                      source={require('../../assets/library/media-empty.png')}
                      style={s.emptyImage}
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
                  <Text style={s.productTitle}>
                    Collections bring products together.
                  </Text>
                  <Text style={s.muted}>
                    Use collections for seasonal edits, best sellers and
                    campaign groups.
                  </Text>
                </View>
                <Text style={s.resultText}>
                  {collCounts.length} collections · {items.length} products
                </Text>
                {collCounts.map(group => (
                  <GroupCard
                    key={group.name}
                    group={group}
                    onPress={() =>
                      setMenu({
                        ...blankItem('Product'),
                        id: group.name,
                        name: group.name,
                        stock: String(group.count),
                      })
                    }
                  />
                ))}
              </>
            )}
          </ScrollView>
          <BottomNavigation selected="More" onSelect={onSelectTab} />
        </>
      )}
      <Modal
        transparent
        visible={filterOpen}
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}
      >
        <Pressable style={s.scrim} onPress={() => setFilterOpen(false)}>
          <Pressable style={s.filterSheet} onPress={e => e.stopPropagation()}>
            <View style={s.sheetHead}>
              <Text style={s.cardTitle}>Filter products</Text>
              <Pressable onPress={() => setFilterOpen(false)}>
                <Icon name="close" size={21} />
              </Pressable>
            </View>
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
                Alert.alert(
                  'Delete item',
                  'This sample item can be removed from the local preview.',
                  [
                    { text: 'Cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => {
                        setItems(old => old.filter(x => x.id !== detail?.id));
                        setDetail(null);
                      },
                    },
                  ],
                )
              }
            >
              <Text style={s.deleteText}>
                Delete {detail?.type.toLowerCase()}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        transparent
        visible={!!menu}
        animationType="slide"
        onRequestClose={() => setMenu(null)}
      >
        <View style={s.scrim}>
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
                setGroupEditor(segment === 'Product' ? 'Category' : segment);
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
                Alert.alert(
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
        </View>
      </Modal>
      <Modal
        transparent
        visible={groupEditor !== null}
        animationType="slide"
        onRequestClose={() => setGroupEditor(null)}
      >
        <View style={s.scrim}>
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
        </View>
      </Modal>
      <Modal
        transparent
        visible={fieldPicker !== null}
        animationType="slide"
        onRequestClose={() => setFieldPicker(null)}
      >
        <View style={s.scrim}>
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
        </View>
      </Modal>
      <Modal
        transparent
        visible={hoursOpen}
        animationType="slide"
        onRequestClose={() => setHoursOpen(false)}
      >
        <View style={s.scrim}>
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
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
              <View key={day} style={s.hourEdit}>
                <Switch
                  value={hours[i]}
                  onValueChange={value =>
                    setHours(old => old.map((v, n) => (n === i ? value : v)))
                  }
                  trackColor={{ true: colors.primary }}
                />
                <Text style={s.hourDay}>{day}</Text>
                <Text style={s.hourTime}>
                  {hours[i] ? '09:00 AM  –  05:00 PM' : 'Closed'}
                </Text>
              </View>
            ))}
            <Pressable
              onPress={() => setHoursOpen(false)}
              style={[s.primaryButton, s.saveHours]}
            >
              <Text style={s.white}>Save hours</Text>
            </Pressable>
          </View>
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
  categoryOptions = defaultCategories,
  collectionOptions = defaultCollections,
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
      {item.image === productPlaceholder ? (
        <View style={[s.rowImage, s.imagePlaceholder]}>
          <Image
            source={productPlaceholder}
            style={s.productPlaceholderIcon}
            resizeMode="contain"
          />
        </View>
      ) : (
        <Image source={item.image} style={s.rowImage} resizeMode="cover" />
      )}
      <View style={s.rowCopy}>
        <Text style={s.productTitle}>{item.name}</Text>
        <Text style={s.muted}>
          {item.category} · {item.collection}
        </Text>
        <Text style={s.price}>
          {money(item.price)} · {item.stock}{' '}
          {item.type === 'Service' ? 'slots' : 'in stock'}
        </Text>
      </View>
      <View style={s.rowEnd}>
        <Badge label={item.status} />
        <Text style={s.sku}>{item.sku}</Text>
        <Pressable onPress={onMenu} style={s.moreButton}>
          <Text>•••</Text>
        </Pressable>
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
      {item.image === productPlaceholder ? (
        <View style={[s.tileImage, s.imagePlaceholder]}>
          <Image
            source={productPlaceholder}
            style={s.productPlaceholderIcon}
            resizeMode="contain"
          />
        </View>
      ) : (
        <Image source={item.image} style={s.tileImage} resizeMode="cover" />
      )}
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
  safe: { flex: 1, backgroundColor: colors.canvas },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  areaTabs: { gap: 25, alignItems: 'center', paddingVertical: 16 },
  areaTab: { alignItems: 'center', paddingBottom: 3 },
  areaText: { color: colors.muted, fontSize: 14, fontWeight: '500' },
  areaActive: { color: colors.primary, fontWeight: '700' },
  underline: {
    height: 2,
    alignSelf: 'stretch',
    backgroundColor: colors.primary,
    marginTop: 9,
  },
  eyebrow: {
    color: colors.primary,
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
    color: '#718278',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 6,
    marginBottom: 18,
  },
  muted: { color: '#718278', fontSize: 13, lineHeight: 19 },
  addButton: {
    height: 54,
    backgroundColor: colors.primary,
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
  segmentOn: { color: colors.primary, fontWeight: '700' },
  segmentLine: {
    position: 'absolute',
    bottom: -1,
    height: 2,
    backgroundColor: colors.primary,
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 9,
    marginBottom: 14,
  },
  statCard: {
    width: '32%',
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
    backgroundColor: colors.mint,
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
    backgroundColor: colors.mint,
  },
  rowCopy: { flex: 1, gap: 3 },
  productTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  price: { fontSize: 14, fontWeight: '700', color: colors.ink, marginTop: 3 },
  rowEnd: { minWidth: 72, alignItems: 'flex-end', gap: 6 },
  badge: {
    overflow: 'hidden',
    borderRadius: 15,
    backgroundColor: '#E7F2E9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    color: colors.primary,
    fontSize: 12,
  },
  badgeDraft: { backgroundColor: '#F0F1F1', color: colors.muted },
  badgeOut: { backgroundColor: '#FDECEF', color: '#DA2446' },
  sku: { color: '#718278', fontSize: 12 },
  moreButton: { paddingHorizontal: 5 },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  tileImage: { width: '100%', height: 120, backgroundColor: colors.mint },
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
  green: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  uploadBox: {
    minHeight: 150,
    borderRadius: 17,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D9E5DC',
    backgroundColor: colors.mint,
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
    borderColor: colors.primary,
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
    backgroundColor: colors.primary,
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
