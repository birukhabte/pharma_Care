const translations = {
  am: {
    // Auth & RBAC
    'Access denied. No token provided.': 'መዳረሻ ተከልክሏል። ምንም ቶከን አልተሰጠም።',
    'Account is inactive or no longer exists.': 'መለያው ንቁ አይደለም ወይም ከአሁን በኋላ የለም።',
    'Invalid token.': 'ልክ ያልሆነ ቶከን።',
    'Invalid credentials': 'የተሳሳተ ኢሜይል ወይም የይለፍ ቃል',
    'Account is inactive. Please contact an administrator.': 'መለያው ንቁ አይደለም። እባክዎ አስተዳዳሪውን ያነጋግሩ።',
    'Server error': 'የአገልጋይ ስህተት',
    'Email already registered': 'ኢሜይሉ አስቀድሞ ተመዝግቧል',
    'Unauthorized - No role found': 'ያልተፈቀደ - ምንም ሚና አልተገኘም',
    'Forbidden - Insufficient permissions': 'የተከለከለ - በቂ ፈቃድ የለም',
    'Forbidden - Role not allowed': 'የተከለከለ - ሚናው አልተፈቀደም',

    // Users
    'User not found': 'ተጠቃሚው አልተገኘም',
    'User created successfully': 'ተጠቃሚው በተሳካ ሁኔታ ተፈጥሯል',
    'User updated successfully': 'የተጠቃሚ መረጃ በተሳካ ሁኔታ ተዘምኗል',
    'User deleted successfully': 'ተጠቃሚው በተሳካ ሁኔታ ተሰርዟል',
    'Password must be at least 8 characters': 'የይለፍ ቃል ቢያንስ 8 ቁምፊዎች መሆን አለበት',
    'All fields are required': 'ሁሉም መስኮች ያስፈልጋሉ',
    'Email already exists': 'ኢሜይሉ አስቀድሞ አለ',
    'Cannot delete your own account': 'የራስዎን መለያ መሰረዝ አይችሉም',

    // Customers
    'Customer not found': 'ደንበኛው አልተገኘም',
    'Customer deleted successfully': 'ደንበኛው በተሳካ ሁኔታ ተሰርዟል',
    'Insufficient loyalty points': 'በቂ የታማኝነት ነጥቦች የሉም',

    // Suppliers
    'Supplier not found': 'አቅራቢው አልተገኘም',
    'Supplier deleted successfully': 'አቅራቢው በተሳካ ሁኔታ ተሰርዟል',

    // Products & Medicines
    'Product not found': 'ምርቱ አልተገኘም',
    'Product deleted successfully': 'ምርቱ በተሳካ ሁኔታ ተሰርዟል',
    'Medicine not found': 'መድኃኒቱ አልተገኘም',
    'Medicine deleted successfully': 'መድኃኒቱ በተሳካ ሁኔታ ተሰርዟል',
    'Valid positive quantity and operation (add|subtract) are required': 'ትክክለኛ አዎንታዊ ብዛት እና ተግባር (add|subtract) ያስፈልጋል',

    // Orders & Sales
    'Order not found': 'ትዕዛዙ አልተገኘም',
    'Customer name and items are required': 'የደንበኛ ስም እና ዕቃዎች ያስፈልጋሉ',
    'User fullName not found in token. Please logout and login again.': 'የተጠቃሚ ሙሉ ስም በቶከን ውስጥ አልተገኘም። እባክዎ ወጥተው እንደገና ይግቡ።',
    'Each item must have a valid medicineId and positive integer quantity': 'እያንዳንዱ ዕቃ ትክክለኛ medicineId እና አዎንታዊ ሙሉ ቁጥር ብዛት ሊኖረው ይገባል',
    'Order created successfully': 'ትዕዛዙ በተሳካ ሁኔታ ተፈጥሯል',
    'Order is not pending': 'ትዕዛዙ በመጠባበቅ ላይ አይደለም',
    'Order was already completed or cancelled': 'ትዕዛዙ አስቀድሞ ተጠናቋል ወይም ተሰርዟል',
    'Order completed successfully and inventory updated': 'ትዕዛዙ በተሳካ ሁኔታ ተጠናቋል እና ክምችቱ ተዘምኗል',
    'Only pending orders can be cancelled': 'በመጠባበቅ ላይ ያሉ ትዕዛዞችን ብቻ መሰረዝ ይቻላል',
    'Order cancelled successfully': 'ትዕዛዙ በተሳካ ሁኔታ ተሰርዟል',
    'Not allowed in production': 'በምርት አካባቢ አይፈቀድም',
    'Sample orders created successfully': 'የናሙና ትዕዛዞች በተሳካ ሁኔታ ተፈጥረዋል',

    // Notifications
    'Notification not found': 'ማሳወቂያው አልተገኘም',
    'All notifications marked as read': 'ሁሉም ማሳወቂያዎች እንደተነበቡ ምልክት ተደርጎባቸዋል',
    'Notification deleted successfully': 'ማሳወቂያው በተሳካ ሁኔታ ተሰርዟል',
    'All read notifications deleted successfully': 'ሁሉም የተነበቡ ማሳወቂያዎች በተሳካ ሁኔታ ተሰርዘዋል',

    // Prescriptions
    'Prescription not found': 'የሐኪም ማዘዣው አልተገኘም',
    'Prescription deleted successfully': 'የሐኪም ማዘዣው በተሳካ ሁኔታ ተሰርዟል',
  },
};

function getLanguageFromRequest(req) {
  const header = req.headers['accept-language'] || '';
  const primary = String(header).split(',')[0].trim().toLowerCase();
  if (primary.startsWith('am')) return 'am';
  return 'en';
}

function translateMessage(lang, text) {
  if (lang !== 'am' || typeof text !== 'string') return text;
  if (translations.am[text]) return translations.am[text];
  return text;
}

function localeMiddleware(req, res, next) {
  const lang = getLanguageFromRequest(req);
  req.lang = lang;

  if (lang === 'am') {
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (body && typeof body === 'object' && !Array.isArray(body)) {
        const localized = { ...body };
        if (typeof localized.error === 'string') {
          localized.error = translateMessage(lang, localized.error);
        }
        if (typeof localized.message === 'string') {
          localized.message = translateMessage(lang, localized.message);
        }
        return originalJson(localized);
      }
      return originalJson(body);
    };
  }

  next();
}

module.exports = {
  getLanguageFromRequest,
  translateMessage,
  localeMiddleware,
};

