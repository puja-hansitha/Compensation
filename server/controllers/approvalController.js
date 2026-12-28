const Request  = require('../models/Request');
const Approval = require('../models/Approval');

async function decide(req, res) {
  try {
    const requestId = parseInt(req.params.id);
    const { decision, reason } = req.body;
    const { userId, role } = req.user;

    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'decision must be "approved" or "rejected".' });
    }
    if (decision === 'rejected' && !reason) {
      return res.status(400).json({ success: false, message: 'A reason is required when rejecting.' });
    }

    const request = await Request.findById(requestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    // Determine which stage this caller acts at
    let stage;
    if (role === 'activity_incharge') {
      stage = 1;
    } else if (role === 'year_incharge' || role === 'hod') {
      stage = 2;
    } else {
      return res.status(403).json({ success: false, message: 'Your role cannot act on approvals.' });
    }

    // Stage 1 checks
    if (stage === 1) {
      if (request.status !== 'pending_activity') {
        return res.status(400).json({ success: false, message: 'This request is not awaiting stage 1 approval.' });
      }
      if (request.activity_incharge.id !== userId) {
        return res.status(403).json({ success: false, message: 'You are not the assigned activity in-charge for this request.' });
      }
    }

    // Stage 2 checks
    if (stage === 2) {
      if (request.status !== 'pending_final') {
        return res.status(400).json({ success: false, message: 'This request is not awaiting stage 2 approval.' });
      }
    }

    const result = await Approval.create({ request_id: requestId, approver_id: userId, stage, decision, reason });

    if (result.conflict) {
      return res.status(409).json({ success: false, message: 'Another approver has already acted on this request.' });
    }

    return res.json({
      success: true,
      data: { request_id: requestId, new_status: result.newStatus },
    });
  } catch (err) {
    console.error('approval decide error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { decide };
