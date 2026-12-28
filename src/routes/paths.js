const ROOTS = {
  AUTH: '/auth',
  DASHBOARD: '/dashboard',
};

export const paths = {
  auth: {
    jwt: {
      signIn: `${ROOTS.AUTH}/sign-in`,
      signUp: `${ROOTS.AUTH}/sign-up`,
    },
  },
  dashboard: {
    root: ROOTS.DASHBOARD,
    request: {
      root: `${ROOTS.DASHBOARD}/request`,
      new: `${ROOTS.DASHBOARD}/request/new`,
    },
    deployment: {
      root: `${ROOTS.DASHBOARD}/deployment`,
      new: `${ROOTS.DASHBOARD}/deployment/new`,
      details: (id) => `${ROOTS.DASHBOARD}/deployment/${id}`,
    },
    attendance: {
      root: `${ROOTS.DASHBOARD}/attendance`,
      matrix: `${ROOTS.DASHBOARD}/attendance/matrix`,
    },
    invoice: {
      root: `${ROOTS.DASHBOARD}/invoice`,
      new: `${ROOTS.DASHBOARD}/invoice/new`,
      details: (id) => `${ROOTS.DASHBOARD}/invoice/${id}`,
    },
    transporterPayment: {
      root: `${ROOTS.DASHBOARD}/transporter-payment`,
      new: `${ROOTS.DASHBOARD}/transporter-payment/new`,
      details: (id) => `${ROOTS.DASHBOARD}/transporter-payment/${id}`,
    },
    advance: {
      root: `${ROOTS.DASHBOARD}/advance`,
    },
    contract: {
      root: `${ROOTS.DASHBOARD}/contract`,
      new: `${ROOTS.DASHBOARD}/contract/new`,
      edit: (id) => `${ROOTS.DASHBOARD}/contract/${id}/edit`,
    },
    customer: {
      root: `${ROOTS.DASHBOARD}/customer`,
      details: (id) => `${ROOTS.DASHBOARD}/customer/${id}`,
    },
    transporter: {
      root: `${ROOTS.DASHBOARD}/transporter`,
      details: (id) => `${ROOTS.DASHBOARD}/transporter/${id}`,
    },
    vehicle: {
      root: `${ROOTS.DASHBOARD}/vehicle`,
      details: (id) => `${ROOTS.DASHBOARD}/vehicle/${id}`,
    },
    driver: {
      root: `${ROOTS.DASHBOARD}/driver`,
    },
    user: {
      root: `${ROOTS.DASHBOARD}/user`,
    },
    settings: {
      root: `${ROOTS.DASHBOARD}/settings`,
    },
  },
};
