const success = (res, data, status = 200, meta = {}) => {
  if (meta.cached) {
    res.setHeader('X-Cache-IP', meta.cached.ip ? 'HIT' : 'MISS');
    res.setHeader('X-Cache-AI', meta.cached.ai ? 'HIT' : 'MISS');
  }
  const { cached, ...rest } = meta;
  const payload = { success: true, data };
  if (Object.keys(rest).length) Object.assign(payload, rest);
  return res.status(status).json(payload);
};

const fail = (res, message, status = 400, extra = {}) =>
  res.status(status).json({ success: false, message, ...extra });

module.exports = { success, fail };
