import { Box, TextField, Typography } from '@mui/material';
import { getHeadingError } from '../../../utilities/content/guideSections';
import { useArticleSection } from '../../../utilities/hooks/useArticleSection';
import { useTheme } from '../../../utilities/hooks/useTheme';

export const defaultMaxLength = 2000;

// An untitled section has no heading above it, so its author may use any.
const headingValidators = [getHeadingError];

// One input of a `GuideTemplate`, under its title. A template sets `title`, the heading it's
// published under, `maxLength` (2000 unless set), `hint` and `required`. Without a `title` it's
// the whole body with no heading.
export function GuideSection({ title, maxLength = defaultMaxLength, hint, required = false }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { field } = useArticleSection(title ?? 'body', {
    hint,
    maxLength,
    required,
    isBody: true,
    heading: title,
    validators: title ? headingValidators : undefined,
  });

  return (
    <Box>
      {
        title && (
          <Typography variant="h4" component="h2" sx={styles.title}>
            {required ? `${title} *` : title}
          </Typography>
        )
      }
      <TextField
        {...field}
        fullWidth
        multiline
        minRows={6}
        slotProps={{ htmlInput: { 'maxLength': maxLength, 'aria-label': title ?? 'Body' } }}
      />
    </Box>
  );
}

function getStyles(theme) {
  return {
    title: {
      mb: 1,
      color: theme.palette.text.primary,
    },
  };
}
