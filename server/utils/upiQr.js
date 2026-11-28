const buildUpiLink = ({ upiId, payeeName, amount, transactionNote }) => {
  const safeUpiId = encodeURIComponent(String(upiId || '').trim());
  const safePayeeName = encodeURIComponent(String(payeeName || 'Gym Management').trim());
  const formattedAmount = Number(amount || 0).toFixed(2);
  const safeNote = encodeURIComponent(String(transactionNote || 'Gym Membership').trim());

  return `upi://pay?pa=${safeUpiId}&pn=${safePayeeName}&am=${formattedAmount}&cu=INR&tn=${safeNote}`;
};

module.exports = {
  buildUpiLink,
};
