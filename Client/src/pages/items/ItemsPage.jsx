import { Box, Typography } from '@mui/material';
import { MechanicChip } from '../../components/chips/MechanicChip';
import { MultiSelectFilter } from '../../components/filters/MultiSelectFilter';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { PageMeta } from '../../components/layout/PageMeta';
import { api } from '../../utilities/api/api';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useTheme } from '../../utilities/hooks/useTheme';
import { getEternalOptions } from '../../utilities/game/eternals';
import { getItemIcon } from '../../utilities/game/gameArt';
import { getMechanics } from '../../utilities/game/mechanics';

// The server filters the items, so no filter has a match of its own.
const filterConfig = {
  search: { initial: '' },
  slot: { initial: '' },
  eternal: { initial: '' },
  mechanics: { initial: [] },
};

export function ItemsPage() {
  const theme = useTheme();
  const styles = getStyles();
  const { items, eternals } = useAppContext();
  const filters = useFilters(filterConfig, {
    pageSize: 20,
    load: (query, signal) => api.items.list(query, signal),
  });
  const itemSlots = [...new Set(items?.map((item) => item.slot))];
  const mechanicNames = [
    ...new Set(items?.flatMap(getMechanics).map((mechanic) => mechanic.name)),
  ].sort((first, second) => first.localeCompare(second));
  const slotOptions = itemSlots.map((slot) => ({ value: slot, label: slot }));

  return (
    <Box component="section" aria-labelledby="items-heading">
      <PageMeta
        title="Items"
        description="Every item in Arkheron, with their lore, abilities and changes in each patch."
      />
      <Typography variant="h1" id="items-heading" sx={styles.heading}>Items</Typography>
      <FilterGrid
        variant="list"
        filters={filters}
        search={{ label: 'Search items', ...filters.bind('search') }}
        loadingLabel="Loading items"
        titleLabel="Item"
        getKey={(item) => item.slug}
        getRow={
          (item) => ({
            to: `/items/${item.slug}`,
            imageUrl: getItemIcon(item.slug),
            title: item.name,
          })
        }
        columns={[
          { label: 'Slot', width: theme.spacing(13), getValue: (item) => item.slot },
          { label: 'Eternal', width: theme.spacing(16), getValue: (item) => item.eternalName ?? 'None' },
          {
            label: 'Mechanics',
            width: `minmax(${theme.spacing(20)}, 1fr)`,
            getValue: (item) => (
              <Box component="ul" sx={styles.mechanics}>
                {
                  item.mechanics.map((mechanic) => (
                    <MechanicChip key={mechanic.name} mechanic={mechanic} />
                  ))
                }
              </Box>
            ),
          },
        ]}
      >
        <SelectFilter label="Slot" options={slotOptions} {...filters.bind('slot')} />
        <SelectFilter label="Eternal" options={getEternalOptions(eternals)} {...filters.bind('eternal')} />
        <MultiSelectFilter label="Mechanics" options={mechanicNames} {...filters.bind('mechanics')} />
      </FilterGrid>
    </Box>
  );
}

function getStyles() {
  return {
    heading: {
      mb: { xs: 2, md: 3 },
    },
    mechanics: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 0.5,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
  };
}
