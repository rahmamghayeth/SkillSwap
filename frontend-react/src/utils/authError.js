const validationMessages = {
  firstName: "Le prénom est invalide.",
  lastName: "Le nom est invalide.",
  email: "Saisissez une adresse e-mail valide.",
  password: "Le mot de passe doit contenir entre 8 et 72 caractères.",
  university: "L'université est invalide.",
  city: "La ville est invalide."
};

function mapValidationErrors(errors) {
  const fields = {};

  if (Array.isArray(errors)) {
    errors.forEach(({ field }) => {
      if (field && validationMessages[field]) fields[field] = validationMessages[field];
    });
  }

  return fields;
}

export default function mapAuthError(error) {
  if (error.code === "VALIDATION_ERROR") {
    const fields = mapValidationErrors(error.errors);
    return Object.keys(fields).length > 0
      ? { fields }
      : { form: "Veuillez vérifier les informations saisies." };
  }

  if (error.code === "EMAIL_TAKEN") return { fields: { email: "Cette adresse e-mail est déjà utilisée." } };
  if (error.code === "INVALID_CREDENTIALS") return { form: "E-mail ou mot de passe incorrect." };
  if (error.code === "ACCOUNT_SUSPENDED") return { form: "Votre compte est suspendu." };
  if (error.code === "RATE_LIMITED") return { form: "Trop de tentatives. Réessayez dans quelques minutes." };
  if (error.code === "NETWORK_ERROR") return { form: "Impossible de joindre le serveur." };

  return { form: "Une erreur est survenue. Veuillez réessayer." };
}
