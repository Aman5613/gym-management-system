const Package = require('../models/Package');

const normalizeFeatures = (features) => {
  if (Array.isArray(features)) {
    return features.map((f) => String(f).trim()).filter(Boolean);
  }
  if (typeof features === 'string') {
    return features
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
  }
  return [];
};

exports.getPackages = async (req, res, next) => {
  try {
    const filter = req.query.activeOnly === 'true' ? { isActive: true } : {};
    const packages = await Package.find(filter).sort({ createdAt: -1 });
    return res.json({ success: true, packages });
  } catch (error) {
    next(error);
  }
};

exports.createPackage = async (req, res, next) => {
  try {
    const { name, description, durationDays, price, features, isActive } = req.body;

    if (!name || durationDays === undefined || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, durationDays, and price are required',
      });
    }

    const pkg = await Package.create({
      name: String(name).trim(),
      description: description !== undefined ? String(description).trim() : '',
      durationDays: Number(durationDays),
      price: Number(price),
      features: normalizeFeatures(features),
      ...(isActive !== undefined && { isActive: Boolean(isActive) }),
    });

    return res.status(201).json({
      success: true,
      message: 'Package created successfully',
      package: pkg,
    });
  } catch (error) {
    next(error);
  }
};

exports.updatePackage = async (req, res, next) => {
  try {
    const { name, description, durationDays, price, features, isActive } = req.body;

    const updates = {};
    if (name !== undefined) updates.name = String(name).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (durationDays !== undefined) updates.durationDays = Number(durationDays);
    if (price !== undefined) updates.price = Number(price);
    if (features !== undefined) updates.features = normalizeFeatures(features);
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const pkg = await Package.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!pkg) {
      return res.status(404).json({
        success: false,
        message: 'Package not found',
      });
    }

    return res.json({
      success: true,
      message: 'Package updated successfully',
      package: pkg,
    });
  } catch (error) {
    next(error);
  }
};

exports.togglePackage = async (req, res, next) => {
  try {
    const pkg = await Package.findById(req.params.id);
    if (!pkg) {
      return res.status(404).json({
        success: false,
        message: 'Package not found',
      });
    }

    pkg.isActive = !pkg.isActive;
    await pkg.save();

    return res.json({
      success: true,
      message: `Package ${pkg.isActive ? 'activated' : 'deactivated'} successfully`,
      package: pkg,
    });
  } catch (error) {
    next(error);
  }
};

exports.deletePackage = async (req, res, next) => {
  try {
    const pkg = await Package.findByIdAndDelete(req.params.id);
    if (!pkg) {
      return res.status(404).json({
        success: false,
        message: 'Package not found',
      });
    }

    return res.json({
      success: true,
      message: 'Package deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
