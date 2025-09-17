export function maskEmail(email: string): string {
  if (!email) return '';
  const [name, domain] = email.split('@');
  if (!domain) return email;
  const maskedName = name.length > 2 ? name[0] + '*'.repeat(name.length - 2) + name[name.length - 1] : name[0] + '*';
  return `${maskedName}@${domain}`;
}

export function maskPhone(phone: string): string {
  if (!phone) return '';
  if (phone.length < 4) return '*'.repeat(phone.length);
  return phone.slice(0, 2) + '****' + phone.slice(-2);
}
