import { Autocomplete, Box, TextField, Typography } from '@mui/material';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';
import { BadgeIcon } from '../users/BadgeIcon';

// Where the signed-in user chooses which of their earned badges shows beside their name, or clears
// it to show none. Nothing shows until they've earned one.
export function BadgePicker() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user, saveBadge } = useCurrentUser();
  const selected = user.badges.find((badge) => badge.id === user.badge?.id) ?? null;

  async function handleChange(badge) {
    try {
      await saveBadge(badge?.id ?? null);
    }
    catch {
      // The failure is already shown, and the choice stays as it was.
    }
  }

  return (
    user.badges.length > 0 && (
      <Autocomplete
        options={user.badges}
        value={selected}
        onChange={(_, badge) => handleChange(badge)}
        getOptionLabel={(badge) => badge.name}
        isOptionEqualToValue={(badge, value) => badge.id === value.id}
        renderOption={({ key, ...props }, badge) => (
          <BadgeOption key={key} badge={badge} {...props} />
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label="My Badges"
            placeholder="No badge"
            slotProps={{
              ...params.slotProps,
              inputLabel: { ...params.slotProps?.inputLabel, shrink: true },
              input: {
                ...params.slotProps?.input,
                startAdornment: selected
                  && <BadgeIcon id={selected.id} sx={styles.selectedIcon} />,
              },
            }}
          />
        )}
        sx={styles.autocomplete}
      />
    )
  );
}

// One badge in the list: the props the list hands each option go on to the item.
function BadgeOption({ badge, ...props }) {
  const theme = useTheme();
  const styles = getOptionStyles(theme);

  return (
    <Box component="li" {...props} sx={styles.root}>
      <BadgeIcon id={badge.id} sx={styles.icon} />
      <Box>
        <Typography variant="body1">{badge.name}</Typography>
        <Typography variant="caption" color="text.secondary">
          {badge.description}
        </Typography>
      </Box>
    </Box>
  );
}

function getOptionStyles(theme) {
  return {
    root: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
    },
    icon: {
      fontSize: theme.spacing(3),
    },
  };
}

function getStyles(theme) {
  return {
    // Sits at the right of the profile header, and takes the header's width where that's narrower.
    autocomplete: {
      width: theme.spacing(40),
      maxWidth: '100%',
    },
    selectedIcon: {
      mr: 1,
      fontSize: theme.spacing(3),
    },
  };
}
