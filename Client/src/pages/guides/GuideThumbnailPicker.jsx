import { Autocomplete, Box, InputAdornment, TextField, Tooltip, Typography } from '@mui/material';
import { guideThumbnails } from '../../utilities/content/guideThumbnails';
import { useArticleSection } from '../../utilities/hooks/useArticleSection';
import { useTheme } from '../../utilities/hooks/useTheme';

// Tiny copies of the images, named by key with the slash a dash. Small enough for Vite to inline,
// so opening the list loads nothing, where the full images include maps of 2235 pixels across.
const previews = import.meta.glob('../../assets/guides/*.webp', {
  eager: true,
  import: 'default',
});
const fallbackKey = 'fallback';

function getPreview({ key, image }) {
  return previews[`../../assets/guides/${key.replace('/', '-')}.webp`] ?? image;
}

export function GuideThumbnailPicker() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { field, setValue } = useArticleSection('thumbnail');
  const selected = guideThumbnails.find(({ key }) => key === (field.value || fallbackKey));

  return (
    <Autocomplete
      options={guideThumbnails}
      groupBy={(option) => option.group}
      value={selected}
      onChange={(event, option) => setValue(option.key === fallbackKey ? '' : option.key)}
      getOptionLabel={(option) => option.label}
      getOptionKey={(option) => option.key}
      isOptionEqualToValue={(option, chosen) => option.key === chosen.key}
      renderOption={({ key, ...props }, option) => (
        <Tooltip
          key={key}
          placement="right"
          title={<Box component="img" src={option.image} alt="" sx={styles.enlarged} />}
          slotProps={{ tooltip: { sx: styles.tooltip } }}
        >
          <Box component="li" {...props} sx={styles.option}>
            <Box component="img" src={getPreview(option)} alt="" sx={styles.image} />
            <Typography variant="body2">{option.label}</Typography>
          </Box>
        </Tooltip>
      )}
      disableClearable
      fullWidth
      renderInput={(params) => (
        <TextField
          {...params}
          label="Thumbnail"
          inputRef={field.inputRef}
          helperText="Shown on the guide's card"
          slotProps={{
            ...params.slotProps,
            inputLabel: { ...params.slotProps.inputLabel, shrink: true },
            input: {
              ...params.slotProps.input,
              startAdornment: (
                <InputAdornment position="start">
                  <Box component="img" src={getPreview(selected)} alt="" sx={styles.image} />
                </InputAdornment>
              ),
            },
          }}
        />
      )}
    />
  );
}

function getStyles(theme) {
  return {
    option: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
    },
    // The full image, which only loads once its tooltip opens.
    tooltip: {
      p: 0.5,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
    },
    enlarged: {
      display: 'block',
      width: theme.spacing(40),
      maxWidth: '100%',
      aspectRatio: '16 / 9',
      objectFit: 'cover',
      borderRadius: theme.tokens.radius.sm,
    },
    image: {
      display: 'block',
      flexShrink: 0,
      width: theme.spacing(8),
      aspectRatio: '16 / 9',
      objectFit: 'cover',
      borderRadius: theme.tokens.radius.sm,
    },
  };
}
