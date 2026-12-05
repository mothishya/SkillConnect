
const Connection = require("../models/Connection");
const User = require("../models/User");
const Notification = require("../models/Notification");

// Send connection request
const sendRequest = async (req, res) => {
  try {
    const { receiverId } = req.body;
    const senderId = req.user.id;

    // Check receiver ID
    if (!receiverId) {
      return res.status(400).json({
        success: false,
        message: "Receiver ID is required",
      });
    }

    // Check whether receiver exists
    const receiver = await User.findById(receiverId);

    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // Prevent sending request to yourself
    if (senderId === receiverId) {
      return res.status(400).json({
        success: false,
        message: "You cannot send a request to yourself",
      });
    }

    // Check existing connection in either direction
    const existingRequest = await Connection.findOne({
      $or: [
        { sender: senderId, receiver: receiverId },
        { sender: receiverId, receiver: senderId },
      ],
    });

    if (existingRequest) {
      return res.status(409).json({
        success: false,
        message: "Connection request or connection already exists",
      });
    }

    // Get sender details
    const sender = await User.findById(senderId).select("name");

    // Create new connection request
    const connection = await Connection.create({
      sender: senderId,
      receiver: receiverId,
    });

    // Create notification for receiver
    await Notification.create({
      recipient: receiverId,
      sender: senderId,
      type: "request_received",
      message: `${sender.name} sent you a connection request`,
      relatedConnection: connection._id,
    });

    res.status(201).json({
      success: true,
      message: "Connection request sent successfully!",
      connection,
    });

  } catch (error) {
    console.error("Send request error:", error.message);

    res.status(500).json({
      success: false,
      message: "Error sending connection request",
    });
  }
};


// Get incoming connection requests
const getIncomingRequests = async (req, res) => {
  try {
    const requests = await Connection.find({
      receiver: req.user.id,
      status: "pending",
    })
      .populate("sender", "name email department college skillsOffered")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });

  } catch (error) {
    console.error("Incoming requests error:", error.message);

    res.status(500).json({
      success: false,
      message: "Error fetching incoming requests",
    });
  }
};


// Accept or reject connection request
const updateRequestStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be accepted or rejected",
      });
    }

    const request = await Connection.findOne({
      _id: id,
      receiver: req.user.id,
      status: "pending",
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pending connection request not found",
      });
    }

    // Get the name of the student updating the request
    const receiver = await User.findById(req.user.id).select("name");

    // Update connection status
    request.status = status;
    await request.save();

    // Notify the original sender
    await Notification.create({
      recipient: request.sender,
      sender: req.user.id,
      type: status === "accepted"
        ? "request_accepted"
        : "request_rejected",
      message: `${receiver.name} ${status} your connection request`,
      relatedConnection: request._id,
    });

    res.status(200).json({
      success: true,
      message: `Connection request ${status} successfully!`,
      request,
    });

  } catch (error) {
    console.error("Update request error:", error.message);

    res.status(500).json({
      success: false,
      message: "Error updating connection request",
    });
  }
};


// Get accepted connections
const getMyConnections = async (req, res) => {
  try {
    const connections = await Connection.find({
      $or: [
        { sender: req.user.id },
        { receiver: req.user.id },
      ],
      status: "accepted",
    })
      .populate(
        "sender",
        "name email department college skillsOffered skillsWanted"
      )
      .populate(
        "receiver",
        "name email department college skillsOffered skillsWanted"
      )
      .sort({ updatedAt: -1 });

    const myConnections = connections.map((connection) => {
      const isSender =
        connection.sender._id.toString() === req.user.id;

      return {
        connectionId: connection._id,
        connectedUser: isSender
          ? connection.receiver
          : connection.sender,
        connectedAt: connection.updatedAt,
      };
    });

    res.status(200).json({
      success: true,
      count: myConnections.length,
      connections: myConnections,
    });

  } catch (error) {
    console.error("Get connections error:", error.message);

    res.status(500).json({
      success: false,
      message: "Error fetching connections",
    });
  }
};


module.exports = {
  sendRequest,
  getIncomingRequests,
  updateRequestStatus,
  getMyConnections,
};
